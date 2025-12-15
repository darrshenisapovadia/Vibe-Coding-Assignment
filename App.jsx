import { useEffect, useMemo, useState } from "react";
import "./index.css";
import { api } from "./api";

function App() {
  const [tasks, setTasks] = useState([]);
  const [title, setTitle] = useState("");
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState("");

  // Load tasks on page load
  async function loadTasks() {
    setLoading(true);
    setError("");
    try {
      const data = await api.list();
      setTasks(data);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadTasks();
  }, []);

  // Progress calculation
  const progress = useMemo(() => {
    const total = tasks.length;
    const done = tasks.filter((t) => t.completed).length;
    const pct = total === 0 ? 0 : Math.round((done / total) * 100);
    return { total, done, pct };
  }, [tasks]);

  // Add task
  async function addTask() {
    const text = title.trim();
    if (!text) return;

    setTitle("");
    setError("");

    const temp = {
      id: `temp-${Date.now()}`,
      title: text,
      completed: false,
    };

    setTasks((prev) => [temp, ...prev]);

    try {
      const created = await api.add(text);
      setTasks((prev) => [
        created,
        ...prev.filter((t) => t.id !== temp.id),
      ]);
    } catch (e) {
      setTasks((prev) => prev.filter((t) => t.id !== temp.id));
      setTitle(text);
      setError(e.message);
    }
  }

  // Complete task
  async function completeTask(task) {
    if (task.completed) return;

    setBusyId(task.id);
    setError("");

    setTasks((prev) =>
      prev.map((t) =>
        t.id === task.id ? { ...t, completed: true } : t
      )
    );

    try {
      await api.complete(task.id);
    } catch (e) {
      setTasks((prev) =>
        prev.map((t) =>
          t.id === task.id ? { ...t, completed: false } : t
        )
      );
      setError(e.message);
    } finally {
      setBusyId(null);
    }
  }

  // Delete task
  async function deleteTask(task) {
    setBusyId(task.id);
    setError("");
    const backup = tasks;

    setTasks((prev) => prev.filter((t) => t.id !== task.id));

    try {
      await api.remove(task.id);
    } catch (e) {
      setTasks(backup);
      setError(e.message);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-zinc-950 to-zinc-900 text-zinc-50">
      <div className="mx-auto max-w-2xl px-4 py-10">
        <h1 className="text-3xl font-semibold mb-2">Task Board</h1>
        <p className="text-zinc-400 mb-6">
          Simple FastAPI + React task manager
        </p>

        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5 shadow-xl">
          {/* Add task */}
          <div className="flex gap-3">
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && addTask()}
              placeholder="Add a task..."
              className="w-full rounded-xl bg-zinc-950 border border-zinc-800 px-4 py-3 outline-none focus:ring-2 focus:ring-zinc-600"
            />
            <button
              onClick={addTask}
              className="rounded-xl bg-white px-4 py-3 font-medium text-black hover:bg-zinc-200"
            >
              Add
            </button>
          </div>

          {/* Error */}
          {error && (
            <div className="mt-3 rounded-xl border border-red-900 bg-red-950/40 px-4 py-2 text-red-300">
              {error}
            </div>
          )}

          {/* Progress */}
          <div className="mt-5">
            <div className="flex justify-between text-sm text-zinc-400">
              <span>{progress.pct}% complete</span>
              <span>
                {progress.done}/{progress.total}
              </span>
            </div>
            <div className="mt-2 h-3 w-full rounded-full bg-zinc-950 border border-zinc-800 overflow-hidden">
              <div
                className="h-full bg-white transition-all"
                style={{ width: `${progress.pct}%` }}
              />
            </div>
          </div>

          {/* Task list */}
          <div className="mt-6 space-y-2">
            {loading ? (
              <p className="text-zinc-400">Loading tasks...</p>
            ) : tasks.length === 0 ? (
              <p className="text-zinc-400">No tasks yet</p>
            ) : (
              tasks.map((task) => (
                <div
                  key={task.id}
                  className="flex items-center justify-between rounded-xl border border-zinc-800 bg-zinc-950/40 px-4 py-3"
                >
                  <label className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      checked={task.completed}
                      disabled={busyId === task.id}
                      onChange={() => completeTask(task)}
                    />
                    <span
                      className={
                        task.completed
                          ? "line-through text-zinc-400"
                          : ""
                      }
                    >
                      {task.title}
                    </span>
                  </label>

                  <button
                    onClick={() => deleteTask(task)}
                    disabled={busyId === task.id}
                    className="text-sm text-zinc-300 hover:text-white"
                  >
                    Delete
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;
