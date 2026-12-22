from typing import Annotated

from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.api.lfs.deps import RecordId, not_found
from app.core.db import get_db
from app.schemas.experience import ExperienceAdminOut, ExperienceIn
from app.services import experiences

router = APIRouter(prefix="/experiences")
Db = Annotated[Session, Depends(get_db)]


@router.get("", response_model=list[ExperienceAdminOut])
def list_experiences(db: Db):
    return experiences.list_all(db)


@router.post("", status_code=status.HTTP_201_CREATED, response_model=ExperienceAdminOut)
def create_experience(data: ExperienceIn, db: Db):
    return experiences.create(db, data)


@router.put("/{experience_id}", response_model=ExperienceAdminOut)
def replace_experience(experience_id: RecordId, data: ExperienceIn, db: Db):
    experience = experiences.get(db, experience_id) or not_found("Experience")
    return experiences.replace(db, experience, data)


@router.delete("/{experience_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_experience(experience_id: RecordId, db: Db) -> None:
    experiences.delete(db, experiences.get(db, experience_id) or not_found("Experience"))
