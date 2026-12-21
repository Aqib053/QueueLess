import uuid

from sqlalchemy import select
from sqlalchemy.orm import Session

from models.dining_table import DiningTable
from models.restaurant import Restaurant

FREE = "free"
OCCUPIED = "occupied"


def list_tables(session: Session, restaurant_id: uuid.UUID) -> list[DiningTable]:
    stmt = (
        select(DiningTable)
        .where(DiningTable.restaurant_id == restaurant_id)
        .order_by(DiningTable.number)
    )
    return list(session.scalars(stmt).all())


def ensure_tables(session: Session, restaurant: Restaurant) -> list[DiningTable]:
    """Create table rows from `table_count`/`seats_per_table` if none exist yet."""
    existing = list_tables(session, restaurant.id)
    if existing:
        return existing
    for n in range(1, restaurant.table_count + 1):
        session.add(
            DiningTable(
                restaurant_id=restaurant.id,
                number=n,
                seats=restaurant.seats_per_table,
            )
        )
    session.flush()
    return list_tables(session, restaurant.id)


def best_fit_free_table(
    tables: list[DiningTable], party_size: int
) -> DiningTable | None:
    """Smallest free table that fits the party; falls back to the largest free one."""
    free = [t for t in tables if t.status == FREE]
    if not free:
        return None
    fitting = sorted((t for t in free if t.seats >= party_size), key=lambda t: (t.seats, t.number))
    if fitting:
        return fitting[0]
    return sorted(free, key=lambda t: (-t.seats, t.number))[0]


def occupy(table: DiningTable, visit_id: uuid.UUID | None) -> None:
    table.status = OCCUPIED
    table.visit_id = visit_id


def free(table: DiningTable) -> None:
    table.status = FREE
    table.visit_id = None
