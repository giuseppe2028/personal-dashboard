import type { Ingredient, Meal, Shopping } from "./types";
const BASE = (import.meta.env.VITE_API_URL ?? "http://localhost:3000").replace(/\/$/, "");

async function req<T>(path: string, method = "GET", body?: unknown): Promise<T> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 10000);
  try {
    const r = await fetch(BASE + path, {
      method, signal: ctrl.signal, credentials: "omit",
      headers: { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const j = await r.json().catch(() => null);
    if (!r.ok || j?.success === false) throw new Error(j?.message ?? j?.error ?? `Errore ${r.status}`);
    return j?.data as T;
  } catch (e) {
    if (e instanceof DOMException || e instanceof TypeError) throw new Error("Server non raggiungibile");
    throw e;
  } finally { clearTimeout(timer); }
}

// Il backend può restituire Meal.Ingredients (Sequelize) con la tabella MealIngredient
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const norm = (m: any): Meal => ({ id: m.id, name: m.name, description: m.description ?? "",
  ingredients: m.ingredients ?? (m.Ingredients ?? []).map((i: any) => ({ ingredientId: i.id, name: i.name,
    quantity: i.MealIngredient?.quantity ?? 0, unit: i.MealIngredient?.unit ?? "g" })) });

export const api = {
  cart: () => req<Shopping[]>("/shopping/cart"),
  addCart: (b: Omit<Shopping, "id" | "checked">) => req<Shopping>("/shopping/cart", "POST", b),
  updateCart: (id: number, b: Partial<Shopping>) => req<Shopping>(`/shopping/cart/${id}`, "PUT", b),
  deleteCart: (id: number) => req<unknown>(`/shopping/cart/${id}`, "DELETE"),
  ingredients: () => req<Ingredient[]>("/ingredients"),
  addIngredient: (b: { name: string; default: boolean }) => req<Ingredient>("/ingredients", "POST", b),
  updateIngredient: (id: number, b: Partial<Ingredient>) => req<Ingredient>(`/ingredients/${id}`, "PUT", b),
  meals: async () => (await req<unknown[]>("/meals")).map(norm),
  meal: async (id: number) => norm(await req(`/meals/${id}`)),
  addMeal: (b: Omit<Meal, "id">) => req<Meal>("/meals", "POST", b),
  updateMeal: (id: number, b: Omit<Meal, "id">) => req<Meal>(`/meals/${id}`, "PUT", b),
  deleteMeal: (id: number) => req<unknown>(`/meals/${id}`, "DELETE"),
};
