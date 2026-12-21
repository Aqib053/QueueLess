import enum
import uuid
from datetime import datetime
from typing import TYPE_CHECKING

from sqlalchemy import BigInteger, DateTime, ForeignKey, Integer, String, func
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from db.base import Base

if TYPE_CHECKING:
    from models.restaurant import Restaurant


class VisitStatus(str, enum.Enum):
    waiting = "waiting"
    seated = "seated"
    cancelled = "cancelled"
    expired = "expired"
    no_show = "no_show"


class Visit(Base):
    __tablename__ = "visits"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    restaurant_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("restaurants.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    phone: Mapped[str | None] = mapped_column(String(64), nullable=True)
    party_size: Mapped[int] = mapped_column(Integer, nullable=False)
    status: Mapped[str] = mapped_column(
        String(32), nullable=False, default=VisitStatus.waiting.value, index=True
    )
    join_time: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    seat_time: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    table_ready_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    reminder_sent_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )

    telegram_chat_id: Mapped[int | None] = mapped_column(BigInteger, nullable=True)

    restaurant: Mapped["Restaurant"] = relationship("Restaurant", back_populates="visits")

    @property
    def telegram_linked(self) -> bool:
        return self.telegram_chat_id is not None
