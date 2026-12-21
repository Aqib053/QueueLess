"""Tiny idempotent schema sync (no Alembic yet): create tables + add missing columns."""

import logging

from sqlalchemy import inspect, text

import models  # noqa: F401  (registers tables on Base.metadata)
from db.base import Base
from db.session import engine

logger = logging.getLogger(__name__)

# (table, column, DDL type) — columns added after the first release.
_ADDED_COLUMNS = [
    ("visits", "telegram_chat_id", "BIGINT"),
    ("restaurants", "owner_id", "VARCHAR(255)"),
    ("restaurants", "seats_per_table", "INTEGER NOT NULL DEFAULT 4"),
]


def ensure_schema() -> None:
    Base.metadata.create_all(bind=engine)
    insp = inspect(engine)
    with engine.begin() as conn:
        for table, column, ddl in _ADDED_COLUMNS:
            existing = {c["name"] for c in insp.get_columns(table)}
            if column not in existing:
                logger.info("Adding column %s.%s", table, column)
                conn.execute(text(f'ALTER TABLE {table} ADD COLUMN {column} {ddl}'))
