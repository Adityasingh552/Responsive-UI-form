"""
FastAPI application entry-point.

Configures CORS, rate-limiting (SlowAPI), and includes all v1 routers.
"""

import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded
from slowapi.util import get_remote_address

from app.api.v1 import aadhaar, pan, submissions
from app.core.config import settings
from app.core.database import Base, engine

# ── Logging ───────────────────────────────────────────────────────────
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s  %(levelname)-8s  %(name)s  %(message)s",
)
logger = logging.getLogger(__name__)

# ── Rate-limiter ──────────────────────────────────────────────────────
limiter = Limiter(key_func=get_remote_address)


# ── Lifespan (startup / shutdown) ─────────────────────────────────────

@asynccontextmanager
async def lifespan(app: FastAPI):
    """Create tables in dev-mode; rely on Alembic in production."""
    if settings.DEV_MODE:
        async with engine.begin() as conn:
            await conn.run_sync(Base.metadata.create_all)
        logger.info("Database tables created (DEV_MODE)")
    yield
    await engine.dispose()


# ── App ───────────────────────────────────────────────────────────────

app = FastAPI(
    title="Udyam Registration API",
    description=(
        "REST API backend for the Udyam Registration form — "
        "Aadhaar + OTP and PAN validation steps."
    ),
    version="0.1.0",
    lifespan=lifespan,
)

# Rate-limit middleware
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Routers ───────────────────────────────────────────────────────────
app.include_router(aadhaar.router, prefix="/api/v1")
app.include_router(pan.router, prefix="/api/v1")
app.include_router(submissions.router, prefix="/api/v1")


# ── Health check ──────────────────────────────────────────────────────

@app.get("/health", tags=["Health"])
async def health_check():
    """Simple health check endpoint."""
    return {"status": "ok"}


# ── Global error handler for consistent error shape ───────────────────

@app.exception_handler(422)
async def validation_exception_handler(request: Request, exc):
    """Re-format FastAPI's default 422 into a consistent error shape."""
    return JSONResponse(
        status_code=422,
        content={
            "detail": "Validation error",
            "errors": exc.errors() if hasattr(exc, "errors") else str(exc),
        },
    )
