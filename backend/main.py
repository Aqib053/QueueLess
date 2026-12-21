import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from slowapi import _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded
from slowapi.middleware import SlowAPIMiddleware

from core.config import settings
from core.limiter import limiter
from db.migrate import ensure_schema
from models import audit_log as audit_log_model  # noqa: F401
from models import restaurant as restaurant_model  # noqa: F401
from models import visit as visit_model  # noqa: F401
from routes import customer, host, restaurants, telegram


def _cors_allow_list(raw: str) -> list[str]:
    origins = [o.strip() for o in raw.split(",") if o.strip()]
    if not origins:
        origins = [
            "http://localhost:3000",
            "http://127.0.0.1:3000",
        ]
    # Browsers treat localhost vs 127.0.0.1 as different origins; pair common dev URLs.
    pairs = [
        ("http://localhost:3000", "http://127.0.0.1:3000"),
    ]
    for a, b in pairs:
        if a in origins and b not in origins:
            origins.append(b)
        elif b in origins and a not in origins:
            origins.append(a)
    return list(dict.fromkeys(origins))


_schema_ready = False


def init_schema_once() -> None:
    global _schema_ready
    if not _schema_ready:
        ensure_schema()
        _schema_ready = True


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_schema_once()
    yield


app = FastAPI(title="QueueLess API", version="1.0.0", lifespan=lifespan)
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)
app.add_middleware(SlowAPIMiddleware)

origins = _cors_allow_list(settings.cors_origins)
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(customer.router)
app.include_router(host.router)
app.include_router(restaurants.router)
app.include_router(telegram.router)


@app.middleware("http")
async def _lazy_schema(request, call_next):
    # Serverless hosts may skip ASGI lifespan; make sure tables exist on first request.
    if not _schema_ready and request.url.path != "/health":
        try:
            init_schema_once()
        except Exception:  # noqa: BLE001 - surface via the request itself, retry next time
            logging.getLogger(__name__).exception("Schema init failed")
    return await call_next(request)


@app.get("/health")
def health():
    return {"status": "ok"}
