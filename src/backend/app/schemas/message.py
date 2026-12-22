from datetime import datetime

from pydantic import BaseModel, ConfigDict


class MessageOut(BaseModel):
    """Admin view of a contact message."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    email: str
    body: str
    read: bool
    created_at: datetime


class MessagePatch(BaseModel):
    model_config = ConfigDict(extra="forbid")

    read: bool
