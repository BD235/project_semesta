from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy.orm import Session

from .. import crud, models, schemas
from ..database import get_db

router = APIRouter(prefix="/todos", tags=["todos"])


def _get_or_404(db: Session, todo_id: int) -> models.Todo:
    todo = crud.get_todo(db, todo_id)
    if todo is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Todo dengan id {todo_id} tidak ditemukan",
        )
    return todo


@router.get("", response_model=schemas.TodoList)
def list_todos(
    completed: bool | None = Query(default=None),
    search: str | None = Query(default=None, max_length=200),
    limit: int = Query(default=20, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
) -> schemas.TodoList:
    items, total = crud.list_todos(
        db,
        completed=completed,
        search=search,
        limit=limit,
        offset=offset,
    )
    return schemas.TodoList(
        items=items,
        total=total,
        limit=limit,
        offset=offset,
    )


@router.get("/{todo_id}", response_model=schemas.TodoRead)
def get_todo(todo_id: int, db: Session = Depends(get_db)) -> models.Todo:
    return _get_or_404(db, todo_id)


@router.post("", response_model=schemas.TodoRead, status_code=status.HTTP_201_CREATED)
def create_todo(
    payload: schemas.TodoCreate, db: Session = Depends(get_db)
) -> models.Todo:
    return crud.create_todo(db, payload)


@router.patch("/{todo_id}", response_model=schemas.TodoRead)
def update_todo(
    todo_id: int,
    payload: schemas.TodoUpdate,
    db: Session = Depends(get_db),
) -> models.Todo:
    todo = _get_or_404(db, todo_id)
    return crud.update_todo(db, todo, payload)


@router.delete("/{todo_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_todo(todo_id: int, db: Session = Depends(get_db)) -> Response:
    todo = _get_or_404(db, todo_id)
    crud.delete_todo(db, todo)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
