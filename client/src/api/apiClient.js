const API_BASE = "/api";

async function request(endpoint, options = {}) {
  const config = {
    headers: { "Content-Type": "application/json" },
    ...options,
  };

  if (config.body && typeof config.body === "object") {
    config.body = JSON.stringify(config.body);
  }

  const response = await fetch(`${API_BASE}${endpoint}`, config);
  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || `Request failed with status ${response.status}`);
  }

  return data;
}

export const api = {
  get: (endpoint) => request(endpoint, { method: "GET" }),
  post: (endpoint, body) => request(endpoint, { method: "POST", body }),
  put: (endpoint, body) => request(endpoint, { method: "PUT", body }),
  delete: (endpoint) => request(endpoint, { method: "DELETE" }),
};

// Shopping Cart (Lista Spesa)
export const shoppingApi = {
  getAll: () => api.get("/shopping/cart"),
  add: (item) => api.post("/shopping/cart", item),
  remove: (id) => api.delete(`/shopping/cart/${id}`),
};

// Meals (Ricette)
export const mealsApi = {
  getAll: () => api.get("/shopping/list"),
  getById: (id) => api.get(`/shopping/list/${id}`),
  create: (meal) => api.post("/shopping/meal", meal),
  update: (id, meal) => api.put(`/shopping/meal/${id}`, meal),
  remove: (id) => api.delete(`/shopping/meal/${id}`),
};

// Ingredients
export const ingredientsApi = {
  getAll: () => api.get("/shopping/ingredients"),
  create: (ingredient) => api.post("/shopping/ingredient", ingredient),
  update: (id, ingredient) => api.put(`/shopping/ingredient/${id}`, ingredient),
  remove: (id) => api.delete(`/shopping/ingredient/${id}`),
};
