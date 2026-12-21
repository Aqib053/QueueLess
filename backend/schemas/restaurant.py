import uuid

from pydantic import BaseModel, Field


class RestaurantCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=255)
    location: str | None = Field(None, max_length=512)
    avg_table_time: int = Field(45, ge=5, le=240)
    table_count: int = Field(10, ge=1, le=500)


class RestaurantUpdate(BaseModel):
    name: str | None = Field(None, min_length=1, max_length=255)
    location: str | None = Field(None, max_length=512)
    avg_table_time: int | None = Field(None, ge=5, le=240)
    table_count: int | None = Field(None, ge=1, le=500)


class RestaurantOut(BaseModel):
    id: uuid.UUID
    name: str
    location: str | None
    avg_table_time: int
    table_count: int

    model_config = {"from_attributes": True}
