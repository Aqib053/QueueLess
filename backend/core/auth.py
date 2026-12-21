"""Staff authentication: verify Clerk session JWTs sent as `Authorization: Bearer`."""

import logging
from functools import lru_cache

import jwt
from fastapi import Depends, HTTPException, Request
from jwt import PyJWKClient

from core.config import settings

logger = logging.getLogger(__name__)

DEV_USER = "dev-user"


@lru_cache(maxsize=1)
def _jwks_client(url: str) -> PyJWKClient:
    return PyJWKClient(url, cache_keys=True)


def require_staff(request: Request) -> str:
    """Return the authenticated staff user id (Clerk `sub`) or raise 401/503."""
    if settings.auth_disabled:
        return DEV_USER

    if not settings.clerk_jwks_url:
        raise HTTPException(status_code=503, detail="Staff auth is not configured")

    header = request.headers.get("authorization", "")
    scheme, _, token = header.partition(" ")
    if scheme.lower() != "bearer" or not token:
        raise HTTPException(status_code=401, detail="Missing bearer token")

    try:
        key = _jwks_client(settings.clerk_jwks_url).get_signing_key_from_jwt(token)
        claims = jwt.decode(
            token,
            key.key,
            algorithms=["RS256"],
            issuer=settings.clerk_issuer or None,
            options={
                "require": ["exp", "sub"],
                "verify_iss": bool(settings.clerk_issuer),
                "verify_aud": False,
            },
        )
    except jwt.PyJWTError as e:
        logger.info("Rejected staff token: %s", e)
        raise HTTPException(status_code=401, detail="Invalid or expired token") from e
    return str(claims["sub"])


StaffUser = Depends(require_staff)
