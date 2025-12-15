from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field
from typing import List
from uuid import uuid4
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
import os

app = FastAPI(title="Task Board API")


class TaskCreate(BaseModel):
    title: str = Field(min_length=1, max_length=120)


class Task(BaseModel):
    id: str
    title: str
    completed: bool


TASKS: List[Task] = []


@app.get("/health")
def health():
    return {"status": "ok"}


@app.get("/tasks", response_model=List[Task])
def list_tasks():
    return TASKS


@app.post("/tasks", response_model=Task, status_code=201)
def add_task(payload: TaskCreate):
    title = payload.title.strip()
    if not title:
        raise HTTPException(status_code=400,
                            detail="Task title cannot be empty")
    task = Task(id=str(uuid4()), title=title, completed=False)
    TASKS.insert(0, task)
    return task


@app.patch("/tasks/{task_id}/complete", response_model=Task)
def complete_task(task_id: str):
    for i, t in enumerate(TASKS):
        if t.id == task_id:
            updated = t.model_copy(update={"completed": True})
            TASKS[i] = updated
            return updated
    raise HTTPException(status_code=404, detail="Task not found")


@app.delete("/tasks/{task_id}", status_code=204)
def delete_task(task_id: str):
    for i, t in enumerate(TASKS):
        if t.id == task_id:
            TASKS.pop(i)
            return
    raise HTTPException(status_code=404, detail="Task not found")


# --------------------------
# Serve React build (dist/)
# --------------------------
FRONTEND_DIST = os.path.join(
    os.path.dirname(__file__),
    "..",
    "frontend",
    "task-board-ui",
    "dist",
)

# If you ran `npm run build`, dist/assets will exist.
# This serves JS/CSS under /assets/...
app.mount(
    "/assets",
    StaticFiles(directory=os.path.join(FRONTEND_DIST, "assets")),
    name="assets",
)


# This serves the React app at /
@app.get("/")
def serve_react():
    return FileResponse(os.path.join(FRONTEND_DIST, "index.html"))
