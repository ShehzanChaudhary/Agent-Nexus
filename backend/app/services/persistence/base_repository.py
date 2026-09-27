import uuid
from collections.abc import Sequence
from typing import Any, Generic, TypeVar

from sqlalchemy import delete, func, select
from sqlalchemy import inspect as sa_inspect
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from backend.app.adapters.logger import logger
from backend.app.core.database import Base
from backend.app.core.exceptions import ConflictError, NotFoundError

ModelT = TypeVar("ModelT", bound=Base)

MYSQL_DUPLICATE_ENTRY = 1062
MAX_PAGE_SIZE = 200
_PROTECTED_FIELDS = {"id", "created_at"}


class BaseRepository(Generic[ModelT]):
    """Provides **asynchronous CRUD operations for any model**.

    ### Rules

    - **Stateless:** The session is not stored in the repository instance. Each method receives the session as an argument.
    - **Never commits:** The repository only performs `flush()`. The **service layer owns the transaction and handles the commit**.
    """

    def __init__(self, model: type[ModelT]) -> None:
        self.model = model
        self._columns = {attr.key for attr in sa_inspect(model).column_attrs}

    # ------------------------------------------------------------ read

    async def get(
        self, session: AsyncSession, entity_id: uuid.UUID, *, options: Sequence[Any] = ()
    ) -> ModelT | None:
        return await session.get(self.model, entity_id, options=options)

    async def get_or_raise(
        self, session: AsyncSession, entity_id: uuid.UUID, *, options: Sequence[Any] = ()
    ) -> ModelT:
        entity = await self.get(session, entity_id, options=options)
        if entity is None:
            raise NotFoundError(f"{self.model.__name__} not found")
        return entity

    async def get_many(
        self,
        session: AsyncSession,
        *,
        where: Sequence[Any] = (),
        options: Sequence[Any] = (),
        offset: int = 0,
        limit: int = 50,
    ) -> Sequence[ModelT]:
        limit = min(max(limit, 1), MAX_PAGE_SIZE)
        statement = select(self.model).where(*where).options(*options)
        created_at = getattr(self.model, "created_at", None)
        if created_at is not None:
            # **ID as a tie-breaker:** `created_at` is precise only to the nearest second. If multiple rows have the same `created_at`, **offset pagination can cause rows to be repeated or skipped**. Using `id` as a secondary sort key ensures a stable ordering.
            statement = statement.order_by(created_at, self.model.id)
        result = await session.execute(statement.offset(max(offset, 0)).limit(limit))
        return result.scalars().all()

    async def count(self, session: AsyncSession, *, where: Sequence[Any] = ()) -> int:
        statement = select(func.count()).select_from(self.model).where(*where)
        return (await session.execute(statement)).scalar_one()

    # ----------------------------------------------------------- write

    async def add(self, session: AsyncSession, entity: ModelT) -> ModelT:
        try:
            # **SAVEPOINT:** If this operation fails, only this section of the transaction is rolled back; the **entire transaction is not rolled back**.
            async with session.begin_nested():
                session.add(entity)
        except IntegrityError as exc:
            self._raise_conflict_or_reraise(exc)
        return entity

    async def update(
        self, session: AsyncSession, entity: ModelT, values: dict[str, Any]
    ) -> ModelT:
        unknown = set(values) - self._columns
        protected = set(values) & _PROTECTED_FIELDS
        if unknown or protected:
            bad = ", ".join(sorted(unknown | protected))
            raise ValueError(f"Unknown or protected field(s) for {self.model.__name__}: {bad}")
        try:
            async with session.begin_nested():
                for key, value in values.items():
                    setattr(entity, key, value)
        except IntegrityError as exc:
            self._raise_conflict_or_reraise(exc)
        return entity

    async def delete_by_id(self, session: AsyncSession, entity_id: uuid.UUID) -> bool:
        """Returns **`True`** if the row existed and was successfully deleted.

    Any related child records are handled by the database through **`ON DELETE`** behavior."""
        result = await session.execute(delete(self.model).where(self.model.id == entity_id))
        return result.rowcount > 0

    # --------------------------------------------------------- internal

    def _raise_conflict_or_reraise(self, exc: IntegrityError) -> None:
        args = getattr(exc.orig, "args", ())
        code = args[0] if args else None
        if code == MYSQL_DUPLICATE_ENTRY:
            raise ConflictError(f"{self.model.__name__} already exists") from exc
        logger.error("Unexpected integrity error on %s (mysql code %s)", self.model.__name__, code)
        raise exc