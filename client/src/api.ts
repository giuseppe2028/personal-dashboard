import type { Ingredient, Meal, ShoppingList, Unit } from "./types";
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

/* eslint-disable @typescript-eslint/no-explicit-any */
// Sequelize restituisce gli ingredienti con la tabella di collegamento annidata (Shopping_Ingredient / Meal_Ingredient)
const normList = (l: any): ShoppingList => ({ id: l.id, name: l.name, createdAt: l.createdAt, count: l.Ingredients ? l.Ingredients.length : null,
  items: (l.Ingredients ?? []).map((i: any) => { const t = i.Shopping_Ingredient ?? {};
    return { ingredientId: i.id, name: i.name, quantity: t.quantity ?? 0, unit: (t.unityOfMeasure ?? "g") as Unit, isDefault: !!t.default, checked: !!t.checked }; }) });
const norm = (m: any): Meal => ({ id: m.id, name: m.name, description: m.description ?? "",
  ingredients: m.ingredients ?? (m.Ingredients ?? []).map((i: any) => { const t = i.Meal_Ingredient ?? i.MealIngredient ?? {};
    return { ingredientId: i.id, name: i.name, quantity: t.quantity ?? 0, unit: (t.unityOfMeasure ?? t.unit ?? "g") as Unit }; }) });
type Patch = Partial<{ quantity: number; unit: Unit; isDefault: boolean; checked: boolean }>;
const item = (p: Patch) => ({ quantity: p.quantity, unityOfMeasure: p.unit, default: p.isDefault, checked: p.checked });
export const sortLists = (l: ShoppingList[]) => [...l].sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt));

export const api = {
  lists: async () => (await req<unknown[]>("/shopping/list")).map(normList),
  list: async (id: number) => normList(await req(`/shopping/list/${id}`)),
  createList: (name: string) => req<{ id: number }>("/shopping/list", "POST", { name }),
  deleteList: (id: number) => req<unknown>(`/shopping/list/${id}`, "DELETE"),
  addItem: (listId: number, ingredientId: number, p: Patch) => req<unknown>(`/shopping/list/${listId}/ingredients`, "POST", { ingredientId, ...item(p) }),
  updateItem: (listId: number, ingredientId: number, p: Patch) => req<unknown>(`/shopping/list/${listId}/ingredients/${ingredientId}`, "PUT", item(p)),
  deleteItem: (listId: number, ingredientId: number) => req<unknown>(`/shopping/list/${listId}/ingredients/${ingredientId}`, "DELETE"),
  ingredients: () => req<Ingredient[]>("/ingredients"),
  addIngredient: (b: { name: string; default: boolean }) => req<Ingredient>("/ingredients", "POST", b),
  updateIngredient: (id: number, b: Partial<Ingredient>) => req<Ingredient>(`/ingredients/${id}`, "PUT", b),
  meals: async () => (await req<unknown[]>("/meals")).map(norm),
  meal: async (id: number) => norm(await req(`/meals/${id}`)),
  addMeal: (b: Omit<Meal, "id">) => req<Meal>("/meals", "POST", b),
  updateMeal: (id: number, b: Omit<Meal, "id">) => req<Meal>(`/meals/${id}`, "PUT", b),
  deleteMeal: (id: number) => req<unknown>(`/meals/${id}`, "DELETE"),
};

/** Riusa l'ingrediente se esiste già (il nome è univoco), altrimenti lo crea. */
export async function ensureIngredient(name: string, isDefault = false): Promise<Ingredient> {
  const found = (await api.ingredients()).find((i) => i.name.trim().toLowerCase() === name.trim().toLowerCase());
  if (!found) return api.addIngredient({ name, default: isDefault });
  if (isDefault && !found.default) await api.updateIngredient(found.id, { default: true });
  return found;
}

/** Aggiunge alla lista; se l'ingrediente c'è già con la stessa unità somma le quantità. */
export async function addToList(list: ShoppingList, ing: { id: number; name: string }, quantity: number, unit: Unit, isDefault: boolean) {
  const ex = list.items.find((i) => i.ingredientId === ing.id);
  if (!ex) return api.addItem(list.id, ing.id, { quantity, unit, isDefault });
  if (ex.unit !== unit) throw new Error(`${ing.name} è già in lista in ${ex.unit}: usa la stessa unità`);
  return api.updateItem(list.id, ing.id, { quantity: ex.quantity + quantity, isDefault: ex.isDefault || isDefault, checked: false });
}
