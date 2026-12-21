from collections.abc import Generator

from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker

from core.config import settings

_url = settings.database_url
if _url.startswith("sqlite"):
    engine = create_engine(_url, connect_args={"check_same_thread": False})
else:
    # Serverless (Vercel): every invocation may be a fresh process, so keep the
    # pool tiny and let the managed Postgres (Neon pooler) do the real pooling.
    _kwargs: dict = {}
    if ":6543/" in _url or "pooler." in _url:
        # Supabase/Neon transaction poolers (pgbouncer) don't support server-side
        # prepared statements, which psycopg3 enables by default.
        _kwargs["connect_args"] = {"prepare_threshold": None}
    engine = create_engine(
        _url, pool_pre_ping=True, pool_size=1, max_overflow=2, **_kwargs
    )

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


def get_db() -> Generator[Session, None, None]:
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
