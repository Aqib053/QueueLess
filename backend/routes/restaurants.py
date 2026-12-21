import uuid

from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy import select
from sqlalchemy.orm import Session

from core.auth import StaffUser
from core.limiter import limiter
from db.session import get_db
from models.restaurant import Restaurant
from schemas.restaurant import RestaurantCreate, RestaurantOut, RestaurantUpdate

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
        owner_id=user_id,
    )
    db.add(r)
    db.commit()
    db.refresh(r)
    return r


@router.get("/my-restaurants", response_model=list[RestaurantOut])
def my_restaurants(db: Session = Depends(get_db), user_id: str = StaffUser):
    stmt = select(Restaurant).where(Restaurant.owner_id == user_id).order_by(Restaurant.name)
    return list(db.scalars(stmt).all())


@router.patch("/restaurants/{restaurant_id}", response_model=RestaurantOut)
def update_restaurant(
    restaurant_id: uuid.UUID,
    body: RestaurantUpdate,
    db: Session = Depends(get_db),
    user_id: str = StaffUser,
):
    r = db.get(Restaurant, restaurant_id)
    if r is None or r.owner_id != user_id:
        raise HTTPException(status_code=404, detail="Restaurant not found")
    for field, value in body.model_dump(exclude_unset=True).items():
        if value is None and field != "location":
            continue
        setattr(r, field, value)
    db.commit()
    db.refresh(r)
    return r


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
