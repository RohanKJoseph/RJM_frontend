export const API_URL = (
  import.meta.env.VITE_API_BASE_URL || "http://localhost:5000"
).replace(/\/+$/, "");

export async function apiRequest(path, options = {}) {
  const headers = {
    ...(options.body ? { "Content-Type": "application/json" } : {}),
    ...(options.headers || {}),
  };

  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers,
  });

  const text = await response.text();

  let data = null;

  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = { error: text };
  }

  if (!response.ok) {
    throw new Error(
      data?.error || `Request failed (HTTP ${response.status})`
    );
  }

  return data;
}

export const get = (path) => apiRequest(path);

export const post = (path, body) =>
  apiRequest(path, {
    method: "POST",
    body: JSON.stringify(body ?? {}),
  });

export const put = (path, body) =>
  apiRequest(path, {
    method: "PUT",
    body: JSON.stringify(body ?? {}),
  });

export const del = (path, body) =>
  apiRequest(path, {
    method: "DELETE",
    ...(body ? { body: JSON.stringify(body) } : {}),
  });

export const screenshotUrl = (id) =>
  id ? `${API_URL}/api/screenshots/${id}` : null;
