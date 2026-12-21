from slowapi import Limiter
from starlette.requests import Request


def client_ip(request: Request) -> str:
    """
    Behind Vercel the socket peer is the proxy, so every user would share one bucket.
    Vercel overwrites X-Forwarded-For with the real client IP; use its first entry.
    """
    xff = request.headers.get("x-forwarded-for", "")
    if xff:
        return xff.split(",")[0].strip()
    return request.client.host if request.client else "unknown"


# NOTE: counters are in-memory, so on serverless they are per warm instance —
# a soft abuse guard, not a hard quota. Swap storage_uri for Redis if that matters.
limiter = Limiter(key_func=client_ip)
