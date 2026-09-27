import asyncio

import backend.app.models
from backend.app.core.database import Base, engine


async def main():
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    await engine.dispose()
    print("done")


asyncio.run(main())