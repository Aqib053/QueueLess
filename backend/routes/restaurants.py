import uuid

from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.orm import Session

from core.limiter import limiter
from db.session import get_db
from models.restaurant import Restaurant
from schemas.restaurant import RestaurantCreate, RestaurantOut

router = APIRouter(prefix="/api", tags=["restaurants"])


@router.post("/restaurants", response_model=RestaurantOut)
@limiter.limit("20/minute")
def create_restaurant(
    request: Request,
    body: RestaurantCreate,
    db: Session = Depends(get_db),
):
    r = Restaurant(
        name=body.name,
        location=body.location,
        avg_table_time=body.avg_table_time,
        table_count=body.table_count,
    )
    db.add(r)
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
