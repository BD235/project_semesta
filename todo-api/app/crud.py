from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from . import models, schemas


def list_todos(
    db: Session,
    *,
    completed: bool | None = None,
    search: str | None = None,
    limit: int = 20,
    offset: int = 0,
) -> tuple[list[models.Todo], int]:
    stmt = select(models.Todo)
    count_stmt = select(func.count()).select_from(models.Todo)

    filters = []
    if completed is not None:
        filters.append(models.Todo.completed == completed)

    if search:
        pattern = f"%{search.strip()}%"
        filters.append(
            or_(
                models.Todo.title.ilike(pattern),
                models.Todo.description.ilike(pattern),
            )
        )

    if filters:
        stmt = stmt.where(*filters)
        count_stmt = count_stmt.where(*filters)

    total = db.scalar(count_stmt) or 0
    items = list(
        db.scalars(
            stmt.order_by(models.Todo.id.desc()).limit(limit).offset(offset)
        )
    )
    return items, total


def get_todo(db: Session, todo_id: int) -> models.Todo | None:
    return db.get(models.Todo, todo_id)


def create_todo(db: Session, data: schemas.TodoCreate) -> models.Todo:
    todo = models.Todo(**data.model_dump())
    db.add(todo)
    db.commit()
    db.refresh(todo)
    return todo


def update_todo(
    db: Session, todo: models.Todo, data: schemas.TodoUpdate
) -> models.Todo:
    payload = data.model_dump(exclude_unset=True)
    for field, value in payload.items():
        setattr(todo, field, value)
    db.commit()
    db.refresh(todo)
    return todo


def delete_todo(db: Session, todo: models.Todo) -> None:
    db.delete(todo)
    db.commit()
