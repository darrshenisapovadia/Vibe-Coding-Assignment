async function request(path, options) {
  const res = await fetch(path, options);
  if (!res.ok) {
    let msg = "Request failed";
    try {
      const data = await res.json();
      msg = data.detail || msg;
    } catch {}
    throw new Error(msg);
  }
  if (res.status === 204) return null;
  return res.json();
}

export const api = {
  list: () => request("/tasks"),
  add: (title) =>
    request("/tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title }),
    }),
  complete: (id) => request(`/tasks/${id}/complete`, { method: "PATCH" }),
  remove: (id) => request(`/tasks/${id}`, { method: "DELETE" }),
};
