from typing import Annotated

from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.api.lfs.deps import RecordId, not_found
from app.core.db import get_db
from app.schemas.message import MessageOut, MessagePatch
from app.services import messages

router = APIRouter(prefix="/messages")
Db = Annotated[Session, Depends(get_db)]


@router.get("", response_model=list[MessageOut])
def list_messages(db: Db):
    return messages.list_all(db)


@router.patch("/{message_id}", response_model=MessageOut)
def update_message(message_id: RecordId, patch: MessagePatch, db: Db):
    message = messages.get(db, message_id) or not_found("Message")
    return messages.set_read(db, message, patch.read)


@router.delete("/{message_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_message(message_id: RecordId, db: Db) -> None:
    messages.delete(db, messages.get(db, message_id) or not_found("Message"))
