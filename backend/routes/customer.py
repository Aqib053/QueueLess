import uuid

from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.orm import Session

from core.limiter import limiter
from db.session import get_db
from schemas.visit import JoinQueueRequest, VisitOut, VisitStatusOut
from services import queue_service

router = APIRouter(prefix="/api", tags=["customer"])


@router.post("/join", response_model=VisitOut)
@limiter.limit("30/minute")
def join_queue(
    request: Request,
    body: JoinQueueRequest,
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
        db.commit()
        return visit
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e)) from e


@router.get("/status/{visit_id}", response_model=VisitStatusOut)
def get_status(
    visit_id: uuid.UUID,
    db: Session = Depends(get_db),
):
    payload = queue_service.build_status_payload(db, visit_id)
    if payload is None:
        raise HTTPException(status_code=404, detail="Visit not found")
    return VisitStatusOut(
        visit=payload["visit"],
        queue_position=payload["queue_position"],
        people_ahead=payload["people_ahead"],
        eta_minutes=payload["eta_minutes"],
        table_ready_expires_at=payload["table_ready_expires_at"],
        restaurant_name=payload["restaurant_name"],
        telegram_link=payload["telegram_link"],
    )


@router.post("/cancel/{visit_id}", response_model=VisitOut)
def cancel_visit(
    visit_id: uuid.UUID,
    db: Session = Depends(get_db),
):
    visit = queue_service.cancel_visit(db, visit_id)
    if visit is None:
        raise HTTPException(status_code=404, detail="Visit not found or not cancellable")
    db.commit()
    return visit
