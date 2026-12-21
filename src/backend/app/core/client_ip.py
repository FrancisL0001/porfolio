from fastapi import Request

from app.core.config import Settings


def client_ip(request: Request, settings: Settings) -> str:
    """Best-effort client identity for rate limiting."""
    if settings.client_ip_header:
        value = request.headers.get(settings.client_ip_header)
        if value:
            # x-forwarded-for style lists: the proxy-appended client address is the first entry.
            return value.split(",")[0].strip()
    return request.client.host if request.client else "unknown"
