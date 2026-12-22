from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.api.lfs.deps import RecordId, not_found
from app.core.db import get_db
from app.schemas.project import ProjectAdminOut, ProjectIn, ProjectOrder
from app.services import projects

router = APIRouter(prefix="/projects")
Db = Annotated[Session, Depends(get_db)]


@router.get("", response_model=list[ProjectAdminOut])
def list_projects(db: Db):
    return projects.list_all(db)


@router.post("", status_code=status.HTTP_201_CREATED, response_model=ProjectAdminOut)
def create_project(data: ProjectIn, db: Db):
    return projects.create(db, data)


# Declared before /{project_id} so "order" is never read as an id.
@router.put("/order", response_model=list[ProjectAdminOut])
def reorder_projects(order: ProjectOrder, db: Db):
    result = projects.reorder(db, order.ids)
    if result is None:
        raise HTTPException(
            status.HTTP_422_UNPROCESSABLE_CONTENT, "The order must list every project exactly once."
        )
    return result


@router.put("/{project_id}", response_model=ProjectAdminOut)
def replace_project(project_id: RecordId, data: ProjectIn, db: Db):
    project = projects.get(db, project_id) or not_found("Project")
    return projects.replace(db, project, data)


@router.delete("/{project_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_project(project_id: RecordId, db: Db) -> None:
    projects.delete(db, projects.get(db, project_id) or not_found("Project"))
