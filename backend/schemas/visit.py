import uuid
from datetime import datetime

from pydantic import BaseModel, Field


class JoinQueueRequest(BaseModel):
    restaurant_id: uuid.UUID
    name: str = Field(..., min_length=1, max_length=255)
    phone: str | None = Field(None, max_length=64)
    party_size: int = Field(..., ge=1, le=50)


class WalkInRequest(BaseModel):
    restaurant_id: uuid.UUID
    name: str = Field(..., min_length=1, max_length=255)
    phone: str | None = Field(None, max_length=64)
    party_size: int = Field(..., ge=1, le=50)


class VisitOut(BaseModel):
    id: uuid.UUID
    restaurant_id: uuid.UUID
    name: str
    phone: str | None
    party_size: int
    status: str
    join_time: datetime
    seat_time: datetime | None
    table_ready_at: datetime | None
    telegram_linked: bool = False

    model_config = {"from_attributes": True}


class VisitStatusOut(BaseModel):
    visit: VisitOut
    queue_position: int
    people_ahead: int
    eta_minutes: int
    table_ready_expires_at: datetime | None
    restaurant_name: str | None = None
    telegram_link: str | None = None


class QueueEntry(BaseModel):
    visit: VisitOut
    queue_position: int
    people_ahead: int
    eta_minutes: int


class HostMetricsOut(BaseModel):
    joined_today: int
    handled_today: int
    seated_today: int
    dropped_today: int


class AuditLogOut(BaseModel):
    id: uuid.UUID
    restaurant_id: uuid.UUID
    visit_id: uuid.UUID | None
    action: str
    guest_name: str
    actor: str | None
    created_at: datetime

    model_config = {"from_attributes": True}


class TableOut(BaseModel):
    id: uuid.UUID
    number: int
    seats: int
    status: str
    visit_id: uuid.UUID | None = None

    model_config = {"from_attributes": True}


class TableStatusIn(BaseModel):
    status: str = Field(..., pattern="^(free|occupied)$")
