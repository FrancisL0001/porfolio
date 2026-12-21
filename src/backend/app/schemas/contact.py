import re
from typing import Annotated, Literal

from pydantic import AfterValidator, BaseModel, ConfigDict, Field, StringConstraints

NAME_MAX = 100
EMAIL_MAX = 254
MESSAGE_MIN = 10
MESSAGE_MAX = 5000

# Deliberately simple: one @, no spaces, a dot in the domain. The address is only used to reply.
_EMAIL = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


def _no_nul(value: str) -> str:
    # Postgres text cannot store NUL; reject it here instead of failing with a 500 on insert.
    if "\x00" in value:
        raise ValueError("must not contain NUL characters")
    return value


def _email(value: str) -> str:
    if not _EMAIL.match(value):
        raise ValueError("must be a valid email address")
    return value


Text = Annotated[str, AfterValidator(_no_nul)]


class ContactIn(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    name: Annotated[Text, StringConstraints(min_length=1, max_length=NAME_MAX)]
    email: Annotated[Text, StringConstraints(min_length=3, max_length=EMAIL_MAX), AfterValidator(_email)]
    message: Annotated[Text, StringConstraints(min_length=MESSAGE_MIN, max_length=MESSAGE_MAX)]
    # Honeypot: hidden from people; bots that fill every field fill this too.
    website: Annotated[str, StringConstraints(max_length=200)] = Field(default="")


class ContactAck(BaseModel):
    status: Literal["received"] = "received"
