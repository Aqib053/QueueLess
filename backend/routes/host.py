import uuid

from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.orm import Session

from core.limiter import limiter
from db.session import get_db
from schemas.visit import (
    AuditLogOut,
    HostMetricsOut,
    QueueEntry,
    VisitOut,
    WalkInRequest,
)
from services import queue_service

router = APIRouter(prefix="/api", tags=["host"])


def _staff_actor(request: Request) -> str | None:
    v = request.headers.get("x-staff-actor", "").strip()
    return v or None


@router.get("/queue/{restaurant_id}", response_model=list[QueueEntry])
def get_queue(
    restaurant_id: uuid.UUID,
    db: Session = Depends(get_db),
):
    if queue_service.get_restaurant_or_none(db, restaurant_id) is None:
        raise HTTPException(status_code=404, detail="Restaurant not found")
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
):
    if queue_service.get_restaurant_or_none(db, restaurant_id) is None:
        raise HTTPException(status_code=404, detail="Restaurant not found")
    return queue_service.todays_metrics(db, restaurant_id)


@router.get("/audit/{restaurant_id}", response_model=list[AuditLogOut])
def get_audit_logs(
    restaurant_id: uuid.UUID,
    db: Session = Depends(get_db),
):
    if queue_service.get_restaurant_or_none(db, restaurant_id) is None:
        raise HTTPException(status_code=404, detail="Restaurant not found")
    return queue_service.latest_audit_logs(db, restaurant_id, limit=50)


@router.post("/seat/{visit_id}", response_model=VisitOut)
def seat_visit(
    request: Request,
    visit_id: uuid.UUID,
    db: Session = Depends(get_db),
):
    visit = queue_service.seat_visit(db, visit_id)
    if visit is None:
        raise HTTPException(status_code=404, detail="Visit not found or not waiting")
    queue_service.log_staff_action(
        db,
        restaurant_id=visit.restaurant_id,
        visit_id=visit.id,
        action="seated",
        guest_name=visit.name,
        actor=_staff_actor(request),
    )
    db.commit()
    return visit


@router.post("/add-walkin", response_model=VisitOut)
@limiter.limit("60/minute")
def add_walkin(
    request: Request,
    body: WalkInRequest,
    db: Session = Depends(get_db),
):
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
            actor=_staff_actor(request),
        )
        db.commit()
        return visit
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e)) from e


@router.post("/no-show/{visit_id}", response_model=VisitOut)
def no_show(
    request: Request,
    visit_id: uuid.UUID,
    db: Session = Depends(get_db),
):
    visit = queue_service.no_show_visit(db, visit_id)
    if visit is None:
        raise HTTPException(status_code=404, detail="Visit not found or not waiting")
    queue_service.log_staff_action(
        db,
        restaurant_id=visit.restaurant_id,
        visit_id=visit.id,
        action="no_show",
        guest_name=visit.name,
        actor=_staff_actor(request),
    )
    db.commit()
    return visit


@router.post("/notify-ready/{visit_id}", response_model=VisitOut)
def notify_ready(
    request: Request,
    visit_id: uuid.UUID,
    db: Session = Depends(get_db),
):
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
        actor=_staff_actor(request),
    )
    db.commit()
    return visit
