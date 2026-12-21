from __future__ import annotations

import uuid
from datetime import UTC, datetime, timedelta
from zoneinfo import ZoneInfo

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from core.config import settings
from models.audit_log import AuditLog
from models.restaurant import Restaurant
from models.visit import Visit, VisitStatus
from services import notification
from services.eta import compute_eta_minutes

WAITING = VisitStatus.waiting.value
HANDLED_STATUSES = {
    VisitStatus.seated.value,
    VisitStatus.cancelled.value,
    VisitStatus.expired.value,
    VisitStatus.no_show.value,
}
DROPPED_STATUSES = {
    VisitStatus.cancelled.value,
    VisitStatus.expired.value,
    VisitStatus.no_show.value,
}


def _now() -> datetime:
    return datetime.now(UTC)


def ordered_waiting_visits(session: Session, restaurant_id: uuid.UUID) -> list[Visit]:
    stmt = (
        select(Visit)
        .where(
            Visit.restaurant_id == restaurant_id,
            Visit.status == WAITING,
        )
        .order_by(Visit.join_time.asc(), Visit.id.asc())
    )
    return list(session.scalars(stmt).all())


def people_ahead_sum_before(
    ordered: list[Visit], visit: Visit
) -> int:
    total = 0
    for v in ordered:
        if v.id == visit.id:
            break
        total += v.party_size
    return total


def queue_position(ordered: list[Visit], visit: Visit) -> int:
    for i, v in enumerate(ordered, start=1):
        if v.id == visit.id:
            return i
    return 0


def expire_and_remind(session: Session, restaurant: Restaurant) -> None:
    """Apply 10-minute expiry after table-ready; send reminder before expiry."""
    now = _now()
    grace = timedelta(minutes=settings.table_ready_grace_minutes)
    reminder_delta = timedelta(minutes=settings.reminder_before_expiry_minutes)
    ordered = ordered_waiting_visits(session, restaurant.id)

    for v in ordered:
        if v.table_ready_at is None:
            continue
        deadline = v.table_ready_at + grace
        if now >= deadline:
            v.status = VisitStatus.expired.value
            continue
        remind_at = deadline - reminder_delta
        if (
            v.reminder_sent_at is None
            and now >= remind_at
            and v.telegram_chat_id is not None
        ):
            notification.send_telegram(
                v.telegram_chat_id,
                f"⏰ Hi {v.name}, we're still holding your table at "
                f"<b>{restaurant.name}</b>, but only for a few more minutes. "
                f"Please come to the host stand or you may lose your spot.",
            )
            v.reminder_sent_at = now

    session.flush()


def get_restaurant_or_none(
    session: Session, restaurant_id: uuid.UUID
) -> Restaurant | None:
    return session.get(Restaurant, restaurant_id)


def join_queue(
    session: Session,
    restaurant_id: uuid.UUID,
    name: str,
    phone: str | None,
    party_size: int,
) -> Visit:
    restaurant = get_restaurant_or_none(session, restaurant_id)
    if restaurant is None:
        raise ValueError("Restaurant not found")

    expire_and_remind(session, restaurant)

    visit = Visit(
        restaurant_id=restaurant_id,
        name=name,
        phone=phone,
        party_size=party_size,
        status=WAITING,
    )
    session.add(visit)
    session.flush()

    session.refresh(visit)
    return visit


def cancel_visit(session: Session, visit_id: uuid.UUID) -> Visit | None:
    visit = session.get(Visit, visit_id)
    if visit is None or visit.status != WAITING:
        return None

    restaurant = visit.restaurant
    visit.status = VisitStatus.cancelled.value
    session.flush()
    expire_and_remind(session, restaurant)
    return visit


def seat_visit(session: Session, visit_id: uuid.UUID) -> Visit | None:
    visit = session.get(Visit, visit_id)
    if visit is None or visit.status != WAITING:
        return None

    visit.status = VisitStatus.seated.value
    visit.seat_time = _now()
    session.flush()
    expire_and_remind(session, visit.restaurant)
    return visit


def no_show_visit(session: Session, visit_id: uuid.UUID) -> Visit | None:
    visit = session.get(Visit, visit_id)
    if visit is None or visit.status != WAITING:
        return None

    visit.status = VisitStatus.no_show.value
    session.flush()
    expire_and_remind(session, visit.restaurant)
    return visit


def notify_table_ready(session: Session, visit_id: uuid.UUID) -> Visit | None:
    visit = session.get(Visit, visit_id)
    if visit is None or visit.status != WAITING:
        return None

    restaurant = visit.restaurant
    if visit.table_ready_at is not None:
        expire_and_remind(session, restaurant)
        return visit

    visit.table_ready_at = _now()
    session.flush()

    notification.send_telegram(
        visit.telegram_chat_id,
        f"🍽️ Hi {visit.name}, your table at <b>{restaurant.name}</b> is ready! "
        f"Please arrive within {settings.table_ready_grace_minutes} minutes.",
    )

    expire_and_remind(session, restaurant)
    return visit


def _status_extras(visit: Visit, restaurant: Restaurant) -> dict:
    return {
        "restaurant_name": restaurant.name,
        "telegram_link": (
            None
            if visit.telegram_chat_id is not None
            else notification.telegram_deep_link(visit.id)
        ),
    }


def link_telegram(
    session: Session, visit_id: uuid.UUID, chat_id: int
) -> Visit | None:
    """Attach a Telegram chat to a waiting visit and confirm to the guest."""
    visit = session.get(Visit, visit_id)
    if visit is None or visit.status != WAITING:
        return None
    visit.telegram_chat_id = chat_id
    session.flush()

    restaurant = visit.restaurant
    ordered = ordered_waiting_visits(session, visit.restaurant_id)
    pos = queue_position(ordered, visit)
    eta = compute_eta_minutes(
        people_ahead_sum_before(ordered, visit),
        restaurant.avg_table_time,
        restaurant.table_count,
    )
    notification.send_telegram(
        chat_id,
        f"✅ You're on the list at <b>{restaurant.name}</b>, {visit.name}.\n"
        f"Position <b>#{pos}</b> · est. wait ~{eta} min.\n"
        f"I'll message you here when your table is ready.",
    )
    return visit


def build_status_payload(session: Session, visit_id: uuid.UUID) -> dict | None:
    visit = session.get(Visit, visit_id)
    if visit is None:
        return None

    restaurant = visit.restaurant
    expire_and_remind(session, restaurant)

    visit = session.get(Visit, visit_id)
    if visit is None:
        return None

    ordered = ordered_waiting_visits(session, visit.restaurant_id)
    if visit.status != WAITING:
        return {
            "visit": visit,
            "queue_position": 0,
            "people_ahead": 0,
            "eta_minutes": 0,
            "table_ready_expires_at": None,
            **_status_extras(visit, restaurant),
        }

    ahead = people_ahead_sum_before(ordered, visit)
    pos = queue_position(ordered, visit)
    eta = compute_eta_minutes(
        ahead, restaurant.avg_table_time, restaurant.table_count
    )

    expires: datetime | None = None
    if visit.table_ready_at:
        expires = visit.table_ready_at + timedelta(
            minutes=settings.table_ready_grace_minutes
        )

    return {
        "visit": visit,
        "queue_position": pos,
        "people_ahead": ahead,
        "eta_minutes": eta,
        "table_ready_expires_at": expires,
        **_status_extras(visit, restaurant),
    }


def build_queue_entries(session: Session, restaurant_id: uuid.UUID) -> list[dict]:
    restaurant = get_restaurant_or_none(session, restaurant_id)
    if restaurant is None:
        return []

    expire_and_remind(session, restaurant)
    ordered = ordered_waiting_visits(session, restaurant_id)
    out: list[dict] = []
    for v in ordered:
        ahead = people_ahead_sum_before(ordered, v)
        pos = queue_position(ordered, v)
        eta = compute_eta_minutes(
            ahead, restaurant.avg_table_time, restaurant.table_count
        )
        out.append(
            {
                "visit": v,
                "queue_position": pos,
                "people_ahead": ahead,
                "eta_minutes": eta,
            }
        )
    return out


def todays_metrics(session: Session, restaurant_id: uuid.UUID) -> dict[str, int]:
    """
    Return basic same-day operational metrics for staff dashboard.
    `today` follows `settings.app_timezone`, not the (UTC) server clock.
    """
    local_now = datetime.now(ZoneInfo(settings.app_timezone))
    local_day_start = local_now.replace(hour=0, minute=0, second=0, microsecond=0)
    local_day_end = local_day_start + timedelta(days=1)

    joined_today_stmt = select(func.count(Visit.id)).where(
        Visit.restaurant_id == restaurant_id,
        Visit.join_time >= local_day_start,
        Visit.join_time < local_day_end,
    )
    joined_today = int(session.scalar(joined_today_stmt) or 0)

    handled_today_stmt = select(func.count(Visit.id)).where(
        Visit.restaurant_id == restaurant_id,
        Visit.join_time >= local_day_start,
        Visit.join_time < local_day_end,
        Visit.status.in_(HANDLED_STATUSES),
    )
    handled_today = int(session.scalar(handled_today_stmt) or 0)
    seated_today_stmt = select(func.count(Visit.id)).where(
        Visit.restaurant_id == restaurant_id,
        Visit.join_time >= local_day_start,
        Visit.join_time < local_day_end,
        Visit.status == VisitStatus.seated.value,
    )
    seated_today = int(session.scalar(seated_today_stmt) or 0)
    dropped_today_stmt = select(func.count(Visit.id)).where(
        Visit.restaurant_id == restaurant_id,
        Visit.join_time >= local_day_start,
        Visit.join_time < local_day_end,
        Visit.status.in_(DROPPED_STATUSES),
    )
    dropped_today = int(session.scalar(dropped_today_stmt) or 0)

    return {
        "joined_today": joined_today,
        "handled_today": handled_today,
        "seated_today": seated_today,
        "dropped_today": dropped_today,
    }


def log_staff_action(
    session: Session,
    *,
    restaurant_id: uuid.UUID,
    action: str,
    guest_name: str,
    visit_id: uuid.UUID | None = None,
    actor: str | None = None,
) -> AuditLog:
    log = AuditLog(
        restaurant_id=restaurant_id,
        visit_id=visit_id,
        action=action,
        guest_name=guest_name,
        actor=actor.strip() if actor else None,
    )
    session.add(log)
    session.flush()
    return log


def latest_audit_logs(
    session: Session, restaurant_id: uuid.UUID, limit: int = 50
) -> list[AuditLog]:
    stmt = (
        select(AuditLog)
        .where(AuditLog.restaurant_id == restaurant_id)
        .order_by(AuditLog.created_at.desc())
        .limit(limit)
    )
    return list(session.scalars(stmt).all())
