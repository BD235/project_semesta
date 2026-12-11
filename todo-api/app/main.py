from contextlib import asynccontextmanager

from fastapi import FastAPI

from .database import Base, engine
from .routers import todos


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    yield


app = FastAPI(
    title="Todo API",
    description="REST API todo sederhana dengan FastAPI dan SQLite.",
    version="1.0.0",
    lifespan=lifespan,
)

app.include_router(todos.router)


@app.get("/health", tags=["health"])
def health() -> dict[str, str]:
    return {"status": "ok"}
