import uuid
from typing import TYPE_CHECKING

from sqlalchemy import Integer, String
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from db.base import Base

if TYPE_CHECKING:
    from models.visit import Visit


class Restaurant(Base):
    __tablename__ = "restaurants"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    location: Mapped[str | None] = mapped_column(String(512), nullable=True)
    avg_table_time: Mapped[int] = mapped_column(Integer, nullable=False, default=45)
    table_count: Mapped[int] = mapped_column(Integer, nullable=False, default=10)
    seats_per_table: Mapped[int] = mapped_column(Integer, nullable=False, default=4, server_default="4")
    owner_id: Mapped[str | None] = mapped_column(String(255), nullable=True, index=True)

    visits: Mapped[list["Visit"]] = relationship(
        "Visit", back_populates="restaurant", cascade="all, delete-orphan"
    )
