from typing import Annotated

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.db import get_db
from app.schemas.education import EducationOut
from app.services import education

router = APIRouter(prefix="/education", tags=["education"])


@router.get("", response_model=list[EducationOut])
def list_education(db: Annotated[Session, Depends(get_db)]):
    return education.list_published(db)
