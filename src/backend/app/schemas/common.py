import re
from datetime import date
from typing import Annotated
from urllib.parse import urlsplit

from pydantic import AfterValidator, BeforeValidator, Field, PlainSerializer, StringConstraints

# Month-precision date: stored as the 1st of the month, sent over the API as "YYYY-MM".
Month = Annotated[date, PlainSerializer(lambda d: d.strftime("%Y-%m"), return_type=str)]

_MONTH = re.compile(r"^(\d{4})-(0[1-9]|1[0-2])$")


def _parse_month(value: object) -> object:
    if not isinstance(value, str) or not (match := _MONTH.match(value)):
        raise ValueError("must be a month as YYYY-MM")
    return date(int(match[1]), int(match[2]), 1)


# Input side of Month: only "YYYY-MM" strings are accepted (no full dates, no numbers).
MonthIn = Annotated[Month, BeforeValidator(_parse_month)]


def no_nul(value: str) -> str:
    # Postgres text cannot store NUL; reject it here instead of failing with a 500 on insert.
    if "\x00" in value:
        raise ValueError("must not contain NUL characters")
    return value


def _blank_to_none(value: object) -> object:
    return None if isinstance(value, str) and not value.strip() else value


def Line(max_length: int) -> type[str]:  # noqa: N802 - reads as a type in annotations
    """Required single-line-ish text: trimmed, non-blank, bounded, NUL-free."""
    return Annotated[  # type: ignore[return-value]
        str, StringConstraints(strip_whitespace=True, min_length=1, max_length=max_length), AfterValidator(no_nul)
    ]


def OptionalLine(max_length: int) -> type[str | None]:  # noqa: N802
    """Optional text: blank becomes None."""
    return Annotated[Line(max_length) | None, BeforeValidator(_blank_to_none)]  # type: ignore[return-value]


def _http_url(value: str) -> str:
    parts = urlsplit(value)
    if parts.scheme not in ("http", "https") or not parts.netloc or any(c.isspace() for c in value):
        raise ValueError("must be an absolute http(s) URL")
    return value


def _image_src(value: str) -> str:
    # Site-relative paths (files in public/) or absolute http(s) URLs. "//host" would load from another site.
    if value.startswith("/") and not value.startswith("//") and not any(c.isspace() for c in value):
        return value
    return _http_url(value)


URL_MAX = 500
HttpUrl = Annotated[OptionalLine(URL_MAX), AfterValidator(lambda v: v if v is None else _http_url(v))]
ImageSrc = Annotated[OptionalLine(URL_MAX), AfterValidator(lambda v: v if v is None else _image_src(v))]

BULLETS_MAX, BULLET_MAX = 10, 300
TECH_MAX, TECH_ITEM_MAX = 20, 40
Bullets = Annotated[list[Line(BULLET_MAX)], Field(max_length=BULLETS_MAX)]
Tech = Annotated[list[Line(TECH_ITEM_MAX)], Field(max_length=TECH_MAX)]
COURSES_MAX, COURSE_MAX = 40, 120
Courses = Annotated[list[Line(COURSE_MAX)], Field(max_length=COURSES_MAX)]


def check_dates_ordered(start: date | None, end: date | None) -> None:
    if start and end and end < start:
        raise ValueError("end must not be before start")
