from typing import Annotated

from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.api.lfs.deps import RecordId, not_found
from app.core.db import get_db
from app.schemas.education import EducationAdminOut, EducationIn
from app.services import education

router = APIRouter(prefix="/education")
Db = Annotated[Session, Depends(get_db)]


@router.get("", response_model=list[EducationAdminOut])
def list_education(db: Db):
    return education.list_all(db)


@router.post("", status_code=status.HTTP_201_CREATED, response_model=EducationAdminOut)
def create_education(data: EducationIn, db: Db):
    return education.create(db, data)


@router.put("/{education_id}", response_model=EducationAdminOut)
def replace_education(education_id: RecordId, data: EducationIn, db: Db):
    item = education.get(db, education_id) or not_found("Education")
    return education.replace(db, item, data)


@router.delete("/{education_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_education(education_id: RecordId, db: Db) -> None:
    education.delete(db, education.get(db, education_id) or not_found("Education"))
