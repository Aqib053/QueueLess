import uuid

from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy import select
from sqlalchemy.orm import Session

from core.auth import StaffUser
from core.limiter import limiter
from db.session import get_db
from models.restaurant import Restaurant
from services import table_service
from schemas.restaurant import RestaurantCreate, RestaurantOut

router = APIRouter(prefix="/api", tags=["restaurants"])


@router.post("/restaurants", response_model=RestaurantOut)
@limiter.limit("20/minute")
def create_restaurant(
    request: Request,
    body: RestaurantCreate,
    db: Session = Depends(get_db),
    user_id: str = StaffUser,
):
    r = Restaurant(
        name=body.name,
        location=body.location,
        avg_table_time=body.avg_table_time,
        table_count=body.table_count,
        seats_per_table=body.seats_per_table,
        owner_id=user_id,
    )
    db.add(r)
    db.flush()
    table_service.ensure_tables(db, r)
    db.commit()
    db.refresh(r)
    return r


@router.get("/my-restaurants", response_model=list[RestaurantOut])
def my_restaurants(db: Session = Depends(get_db), user_id: str = StaffUser):
    stmt = select(Restaurant).where(Restaurant.owner_id == user_id).order_by(Restaurant.name)
    return list(db.scalars(stmt).all())


@router.get("/restaurants/{restaurant_id}", response_model=RestaurantOut)
def get_restaurant(
    restaurant_id: str,
    db: Session = Depends(get_db),
):
    try:
        rid = uuid.UUID(restaurant_id)
    except ValueError as e:
        raise HTTPException(status_code=400, detail="Invalid restaurant id") from e
    r = db.get(Restaurant, rid)
    if r is None:
        raise HTTPException(status_code=404, detail="Restaurant not found")
    return r
