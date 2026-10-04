from collections.abc import AsyncGenerator
from contextlib import asynccontextmanager

from fastapi import Depends, FastAPI, Request, status
from fastapi.exceptions import RequestValidationError
from backend.app.core.deps import get_current_user
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from backend.app.adapters.logger import logger
from backend.app.api.routes import agents, skills, tools, chat, conversations, auth
from backend.app.core.config import get_settings
from backend.app.core.database import engine
from backend.app.core.exceptions import AppError, ConflictError, NotFoundError, AuthenticationError
from backend.app.services.orchestration.built_in_tools import register_builtin_tools
from backend.app.services.orchestration.skill_tool import register_skill_tool

register_builtin_tools()
register_skill_tool()

settings = get_settings()

@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncGenerator[None, None]:
    logger.info("%s starting up", settings.app_name)
    yield
    logger.info("%s shutting down", settings.app_name)
    await engine.dispose()

app = FastAPI(title=settings.app_name, debug=settings.debug, lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---------------------------------------------------------------- errors

@app.exception_handler(AuthenticationError)
async def authentication_error_handler(request: Request, exc: AuthenticationError) -> JSONResponse:
    return JSONResponse(status_code=status.HTTP_401_UNAUTHORIZED, content={"detail": exc.message})

@app.exception_handler(NotFoundError)
async def handle_not_found(request: Request, exc: NotFoundError) -> JSONResponse:
    return JSONResponse(status_code=status.HTTP_404_NOT_FOUND, content={"detail": exc.message})

@app.exception_handler(ConflictError)
async def handle_conflict(request: Request, exc: ConflictError) -> JSONResponse:
    return JSONResponse(status_code=status.HTTP_409_CONFLICT, content={"detail": exc.message})

@app.exception_handler(AppError)
async def handle_app_error(request: Request, exc: AppError) -> JSONResponse:
    # Any other **`AppError` subclass** that does not have a specific handler defined above, serving as a **safety-net handler**.
    logger.error("Unhandled AppError: %s", exc.message)
    return JSONResponse(status_code=status.HTTP_400_BAD_REQUEST, content={"detail": exc.message})

@app.exception_handler(ValueError)
async def handle_value_error(request: Request, exc: ValueError) -> JSONResponse:
    # A **`ValueError` raised inside a service**, such as during **MCP secrets validation** (see File 23).
    return JSONResponse(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, content={"detail": str(exc)})

@app.exception_handler(RequestValidationError)
async def handle_validation_error(request: Request, exc: RequestValidationError) -> JSONResponse:
    # The default handler returns the **entire request in the `input` field**, including secrets (see the warning in File 10).

    #So we create our own handler that returns **only the field path and error message** and **never includes `input`**.
    errors = [{"field": ".".join(str(p) for p in e["loc"]), "message": e["msg"]} for e in exc.errors()]
    return JSONResponse(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, content={"detail": errors})

# -------------------------------------------------------------- routers

protected = [Depends(get_current_user)]

app.include_router(agents.router, dependencies=protected)
app.include_router(skills.router, dependencies=protected)
app.include_router(tools.router, dependencies=protected)
app.include_router(chat.router)           # authenticates inside the route (see chat.py)
app.include_router(conversations.router)  # authenticates inside each route (needs the user id)
app.include_router(auth.router)           # public: signup and login

@app.get("/health")
async def health() -> dict[str, str]:
    return {"status": "ok"}