import uuid

from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.orm import Session

from core.auth import StaffUser
from core.limiter import limiter
from db.session import get_db
from models.dining_table import DiningTable
from schemas.visit import (
    AuditLogOut,
    HostMetricsOut,
    QueueEntry,
    TableOut,
    TableStatusIn,
    VisitOut,
    WalkInRequest,
)
from models.restaurant import Restaurant
from models.visit import Visit
from services import queue_service, table_service

router = APIRouter(prefix="/api", tags=["host"])


def _owned_restaurant(db: Session, restaurant_id: uuid.UUID, user_id: str) -> Restaurant:
    r = queue_service.get_restaurant_or_none(db, restaurant_id)
    # 404 (not 403) for other people's venues so ids can't be probed.
    if r is None or r.owner_id != user_id:
        raise HTTPException(status_code=404, detail="Restaurant not found")
    return r


def _owned_visit(db: Session, visit_id: uuid.UUID, user_id: str) -> Visit:
    v = db.get(Visit, visit_id)
    if v is None or v.restaurant.owner_id != user_id:
        raise HTTPException(status_code=404, detail="Visit not found")
    return v


@router.get("/queue/{restaurant_id}", response_model=list[QueueEntry])
def get_queue(
    restaurant_id: uuid.UUID,
    db: Session = Depends(get_db),
    user_id: str = StaffUser,
):
    _owned_restaurant(db, restaurant_id, user_id)
    rows = queue_service.build_queue_entries(db, restaurant_id)
    return [
        QueueEntry(
            visit=r["visit"],
            queue_position=r["queue_position"],
            people_ahead=r["people_ahead"],
            eta_minutes=r["eta_minutes"],
        )
        for r in rows
    ]


@router.get("/metrics/{restaurant_id}", response_model=HostMetricsOut)
def get_metrics(
    restaurant_id: uuid.UUID,
    db: Session = Depends(get_db),
    user_id: str = StaffUser,
):
    _owned_restaurant(db, restaurant_id, user_id)
    return queue_service.todays_metrics(db, restaurant_id)


@router.get("/audit/{restaurant_id}", response_model=list[AuditLogOut])
def get_audit_logs(
    restaurant_id: uuid.UUID,
    db: Session = Depends(get_db),
    user_id: str = StaffUser,
):
    _owned_restaurant(db, restaurant_id, user_id)
    return queue_service.latest_audit_logs(db, restaurant_id, limit=50)


@router.post("/seat/{visit_id}", response_model=VisitOut)
def seat_visit(
    visit_id: uuid.UUID,
    db: Session = Depends(get_db),
    user_id: str = StaffUser,
):
    _owned_visit(db, visit_id, user_id)
    visit = queue_service.seat_visit(db, visit_id)
    if visit is None:
        raise HTTPException(status_code=404, detail="Visit not found or not waiting")
    tables = table_service.ensure_tables(db, visit.restaurant)
    table = table_service.best_fit_free_table(tables, visit.party_size)
    if table is not None:
        table_service.occupy(table, visit.id)
    queue_service.log_staff_action(
        db,
        restaurant_id=visit.restaurant_id,
        visit_id=visit.id,
        action="seated",
        guest_name=visit.name,
        actor=user_id,
    )
    db.commit()
    return visit


@router.post("/add-walkin", response_model=VisitOut)
@limiter.limit("60/minute")
def add_walkin(
    request: Request,
    body: WalkInRequest,
    db: Session = Depends(get_db),
    user_id: str = StaffUser,
):
    _owned_restaurant(db, body.restaurant_id, user_id)
    try:
        visit = queue_service.join_queue(
            db,
            body.restaurant_id,
            body.name,
            body.phone,
            body.party_size,
        )
        queue_service.log_staff_action(
            db,
            restaurant_id=visit.restaurant_id,
            visit_id=visit.id,
            action="walk_in",
            guest_name=visit.name,
            actor=user_id,
        )
        db.commit()
        return visit
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e)) from e


@router.post("/no-show/{visit_id}", response_model=VisitOut)
def no_show(
    visit_id: uuid.UUID,
    db: Session = Depends(get_db),
    user_id: str = StaffUser,
):
    _owned_visit(db, visit_id, user_id)
    visit = queue_service.no_show_visit(db, visit_id)
    if visit is None:
        raise HTTPException(status_code=404, detail="Visit not found or not waiting")
    queue_service.log_staff_action(
        db,
        restaurant_id=visit.restaurant_id,
        visit_id=visit.id,
        action="no_show",
        guest_name=visit.name,
        actor=user_id,
    )
    db.commit()
    return visit


@router.post("/notify-ready/{visit_id}", response_model=VisitOut)
def notify_ready(
    visit_id: uuid.UUID,
    db: Session = Depends(get_db),
    user_id: str = StaffUser,
):
    _owned_visit(db, visit_id, user_id)
    """
    Notify guest that table is ready; starts the grace-period timer (PRD §12).
    """
    visit = queue_service.notify_table_ready(db, visit_id)
    if visit is None:
        raise HTTPException(status_code=404, detail="Visit not found or not waiting")
    queue_service.log_staff_action(
        db,
        restaurant_id=visit.restaurant_id,
        visit_id=visit.id,
        action="table_ready",
        guest_name=visit.name,
        actor=user_id,
    )
    db.commit()
    return visit


@router.get("/tables/{restaurant_id}", response_model=list[TableOut])
def get_tables(
    restaurant_id: uuid.UUID,
    db: Session = Depends(get_db),
    user_id: str = StaffUser,
):
    r = _owned_restaurant(db, restaurant_id, user_id)
    tables = table_service.ensure_tables(db, r)
    db.commit()
    return tables


@router.post("/tables/{table_id}/status", response_model=TableOut)
def set_table_status(
    table_id: uuid.UUID,
    body: TableStatusIn,
    db: Session = Depends(get_db),
    user_id: str = StaffUser,
):
    t = db.get(DiningTable, table_id)
    if t is None:
        raise HTTPException(status_code=404, detail="Table not found")
    _owned_restaurant(db, t.restaurant_id, user_id)
    if body.status == table_service.FREE:
        table_service.free(t)
    else:
        table_service.occupy(t, None)
    db.commit()
    return t
