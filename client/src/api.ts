import type {
  BalanceItem,
  BalanceSummary,
  CalculateBalanceInput,
  CashFlowItem,
  CashFlowSummary,
  CategoriaContoEnum,
  CategoriaSpesaEnum,
  ContoEnum,
  CreateCashFlowInput,
  CsvUploadResult,
  FinanceEnums,
  Ingredient,
  Meal,
  PagedResponse,
  ShoppingList,
  TipoMovimentoEnum,
  Unit,
  UpdateCashFlowInput,
  UpsertBalanceInput,
} from "./types";

function normalizeBaseUrl(raw?: string): string {
  const val = (raw ?? "").trim();
  if (!val) return "http://localhost:8080";
  const withScheme =
    val.startsWith("http://") || val.startsWith("https://") ? val : `https://${val}`;
  return withScheme.replace(/\/$/, "");
}

const BASE = normalizeBaseUrl(import.meta.env.VITE_API_URL);

function qs(params: Record<string, string | number | undefined | null>): string {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && String(v).trim() !== "") {
      sp.set(k, String(v));
    }
  }
  const s = sp.toString();
  return s ? `?${s}` : "";
}

async function req<T>(
  path: string,
  method = "GET",
  body?: unknown,
  timeoutMs = 65000
): Promise<T> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const r = await fetch(BASE + path, {
      method,
      signal: ctrl.signal,
      credentials: "omit",
      headers: body !== undefined ? { "Content-Type": "application/json" } : undefined,
      body: body === undefined ? undefined : JSON.stringify(body),
    });

    if (r.status === 204) return undefined as T;

    const text = await r.text();
    let j: Record<string, unknown> | null = null;
    try {
      j = text ? (JSON.parse(text) as Record<string, unknown>) : null;
    } catch {
      j = null;
    }

    if (!r.ok) {
      const msg =
        (typeof j?.error === "string" && j.error) ||
        (typeof j?.message === "string" && j.message) ||
        (text && text.length < 200 ? text : "") ||
        `Errore ${r.status}`;
      throw new Error(msg);
    }

    // Compatibilità sia con JSON diretto (Ktor) che eventuale wrapper { data }
    if (j && typeof j === "object" && "success" in j && "data" in j) {
      return j.data as T;
    }
    return (j ?? (text as unknown)) as T;
  } catch (e) {
    if (e instanceof DOMException && e.name === "AbortError") {
      throw new Error("Richiesta scaduta (timeout)");
    }
    if (e instanceof TypeError) {
      throw new Error("Server non raggiungibile");
    }
    throw e;
  } finally {
    clearTimeout(timer);
  }
}

async function uploadForm<T>(
  path: string,
  formData: FormData,
  timeoutMs = 90000
): Promise<T> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const r = await fetch(BASE + path, {
      method: "POST",
      signal: ctrl.signal,
      credentials: "omit",
      body: formData,
    });
    const text = await r.text();
    let j: Record<string, unknown> | null = null;
    try {
      j = text ? (JSON.parse(text) as Record<string, unknown>) : null;
    } catch {
      j = null;
    }
    if (!r.ok) {
      const msg =
        (typeof j?.error === "string" && j.error) ||
        (typeof j?.message === "string" && j.message) ||
        (text && text.length < 200 ? text : "") ||
        `Errore ${r.status}`;
      throw new Error(msg);
    }
    return j as T;
  } catch (e) {
    if (e instanceof DOMException && e.name === "AbortError") {
      throw new Error("Upload scaduto (Gemini ha impiegato troppo tempo)");
    }
    if (e instanceof TypeError) {
      throw new Error("Server non raggiungibile");
    }
    throw e;
  } finally {
    clearTimeout(timer);
  }
}

/* eslint-disable @typescript-eslint/no-explicit-any */
const normUnit = (u: unknown): Unit => (u === "pz" ? "pz" : "g");

const normList = (l: any): ShoppingList => {
  // Ktor ShoppingDto: { id, name, items: [{ id, ingredient: { id, name, ... }, quantity, unityOfMeasure, default, checked }] }
  if (Array.isArray(l?.items)) {
    const items = l.items.map((it: any) => ({
      ingredientId: it.ingredient?.id ?? it.ingredientId ?? it.id,
      name: it.ingredient?.name ?? it.name ?? "",
      quantity: Number(it.quantity ?? 1),
      unit: normUnit(it.unityOfMeasure ?? it.unit),
      isDefault: Boolean(it.default ?? it.isDefault),
      checked: Boolean(it.checked),
    }));
    return {
      id: l.id,
      name: l.name,
      createdAt: l.createdAt,
      count: items.length,
      items,
    };
  }
  // Fallback legacy format
  return {
    id: l.id,
    name: l.name,
    createdAt: l.createdAt,
    count: l.Ingredients ? l.Ingredients.length : null,
    items: (l.Ingredients ?? []).map((i: any) => {
      const t = i.Shopping_Ingredient ?? {};
      return {
        ingredientId: i.id,
        name: i.name,
        quantity: t.quantity ?? 0,
        unit: normUnit(t.unityOfMeasure),
        isDefault: !!t.default,
        checked: !!t.checked,
      };
    }),
  };
};

const normMeal = (m: any): Meal => ({
  id: m.id,
  name: m.name,
  description: m.description ?? "",
  kcal: m.kcal,
  protein: m.protein,
  carb: m.carb,
  fat: m.fat,
  cookingTime: m.cookingTime,
  preparation: m.preparation,
  ingredients: (m.ingredients ?? []).map((i: any) => {
    // Ktor MealIngredientDto: { ingredient: { id, name, ... }, unityOfMeasure, quantity }
    if (i.ingredient) {
      return {
        ingredientId: i.ingredient.id,
        name: i.ingredient.name,
        quantity: Number(i.quantity ?? 0),
        unit: normUnit(i.unityOfMeasure ?? i.unit),
      };
    }
    return {
      ingredientId: i.ingredientId ?? i.id,
      name: i.name ?? "",
      quantity: Number(i.quantity ?? 0),
      unit: normUnit(i.unityOfMeasure ?? i.unit),
    };
  }),
});
/* eslint-enable @typescript-eslint/no-explicit-any */

type ItemPatch = {
  quantity: number;
  unit: Unit;
  isDefault?: boolean;
  checked?: boolean;
};

export const sortLists = (l: ShoppingList[]) =>
  [...l].sort((a, b) => {
    if (a.createdAt && b.createdAt) {
      return +new Date(b.createdAt) - +new Date(a.createdAt);
    }
    return b.id - a.id;
  });

export interface CashFlowQueryParams {
  page?: number;
  size?: number;
  conto?: ContoEnum | "";
  tipo?: TipoMovimentoEnum | "";
  anno?: number | "";
  mese?: number | "";
  categoria?: CategoriaSpesaEnum | "";
  q?: string;
  sortBy?: string;
  sortDir?: "asc" | "desc";
}

export interface CashFlowSummaryParams {
  anno?: number | "";
  mese?: number | "";
  conto?: ContoEnum | "";
  categoria?: CategoriaSpesaEnum | "";
  tipo?: TipoMovimentoEnum | "";
}

export interface BalanceQueryParams {
  anno?: number | "";
  mese?: number | "";
  conto?: ContoEnum | "";
  categoria?: CategoriaContoEnum | "";
  sortBy?: string;
  sortDir?: "asc" | "desc";
}

export const api = {
  // ── Shopping ──────────────────────────────────────────────────────────────
  lists: async () => (await req<unknown[]>("/shopping")).map(normList),
  list: async (id: number) => normList(await req(`/shopping/${id}`)),
  createList: async (name: string) =>
    normList(await req("/shopping", "POST", { name })),
  renameList: async (id: number, name: string) =>
    normList(await req(`/shopping/${id}`, "PUT", { name })),
  deleteList: (id: number) => req<void>(`/shopping/${id}`, "DELETE"),
  addItem: async (listId: number, ingredientId: number, p: ItemPatch) =>
    normList(
      await req(`/shopping/${listId}/ingredients`, "POST", {
        ingredientId,
        quantity: p.quantity,
        unityOfMeasure: p.unit,
        default: !!p.isDefault,
        checked: !!p.checked,
      })
    ),
  updateItem: async (listId: number, ingredientId: number, p: ItemPatch) =>
    normList(
      await req(`/shopping/${listId}/ingredients/${ingredientId}`, "PUT", {
        ingredientId,
        quantity: p.quantity,
        unityOfMeasure: p.unit,
        default: !!p.isDefault,
        checked: !!p.checked,
      })
    ),
  toggleItem: async (listId: number, ingredientId: number, checked: boolean) =>
    normList(
      await req(`/shopping/${listId}/ingredients/${ingredientId}/check`, "PATCH", {
        checked,
      })
    ),
  deleteItem: (listId: number, ingredientId: number) =>
    req<void>(`/shopping/${listId}/ingredients/${ingredientId}`, "DELETE"),

  // ── Ingredients ───────────────────────────────────────────────────────────
  ingredients: () => req<Ingredient[]>("/ingredients"),
  addIngredient: (b: { name: string; default: boolean }) =>
    req<Ingredient>("/ingredients", "POST", b),
  updateIngredient: (id: number, b: Partial<Ingredient>) =>
    req<Ingredient>(`/ingredients/${id}`, "PUT", b),

  // ── Meals ─────────────────────────────────────────────────────────────────
  meals: async () => (await req<unknown[]>("/meals")).map(normMeal),
  meal: async (id: number) => normMeal(await req(`/meals/${id}`)),
  addMeal: async (b: Omit<Meal, "id">) =>
    normMeal(
      await req(
        "/meals",
        "POST",
        {
          name: b.name,
          description: b.description ?? "",
          ingredients: b.ingredients.map((g) => g.name),
        },
        60000
      )
    ),
  updateMeal: async (id: number, b: Omit<Meal, "id">) =>
    normMeal(
      await req(`/meals/${id}`, "PUT", {
        id,
        name: b.name,
        description: b.description ?? "",
        kcal: b.kcal ?? 0,
        protein: b.protein ?? 0,
        carb: b.carb ?? 0,
        fat: b.fat ?? 0,
        cookingTime: b.cookingTime ?? 0,
        preparation: b.preparation ?? "",
        ingredients: b.ingredients.map((g) => ({
          ingredient: {
            id: g.ingredientId ?? 0,
            name: g.name,
          },
          quantity: g.quantity,
          unityOfMeasure: g.unit,
        })),
      })
    ),
  deleteMeal: (id: number) => req<void>(`/meals/${id}`, "DELETE"),

  // ── Finanze: CashFlow ─────────────────────────────────────────────────────
  financeEnums: () => req<FinanceEnums>("/api/cashflow/enums"),
  cashFlowList: (params: CashFlowQueryParams = {}) =>
    req<PagedResponse<CashFlowItem>>(`/api/cashflow${qs(params as Record<string, string | number | undefined>)}`),
  cashFlowSummary: (params: CashFlowSummaryParams = {}) =>
    req<CashFlowSummary>(`/api/cashflow/summary${qs(params as Record<string, string | number | undefined>)}`),
  createCashFlow: (body: CreateCashFlowInput) =>
    req<CashFlowItem>("/api/cashflow", "POST", body),
  updateCashFlow: (id: number, body: UpdateCashFlowInput) =>
    req<CashFlowItem>(`/api/cashflow/${id}`, "PUT", body),
  deleteCashFlow: (id: number) => req<void>(`/api/cashflow/${id}`, "DELETE"),
  uploadCashFlowCsv: (conto: ContoEnum, file: File) => {
    const fd = new FormData();
    fd.append("conto", conto);
    fd.append("file", file);
    return uploadForm<CsvUploadResult>("/api/cashflow/upload", fd, 90000);
  },

  // ── Finanze: Balance / Patrimonio ─────────────────────────────────────────
  balances: (params: BalanceQueryParams = {}) =>
    req<BalanceItem[]>(`/api/balance${qs(params as Record<string, string | number | undefined>)}`),
  balanceSummary: (anno?: number | "") =>
    req<BalanceSummary>(`/api/balance/summary${qs({ anno })}`),
  upsertBalance: (body: UpsertBalanceInput) =>
    req<BalanceItem>("/api/balance", "POST", body),
  updateBalance: (id: number, body: UpsertBalanceInput) =>
    req<BalanceItem>(`/api/balance/${id}`, "PUT", body),
  deleteBalance: (id: number) => req<void>(`/api/balance/${id}`, "DELETE"),
  calculateBalance: (body: CalculateBalanceInput) =>
    req<BalanceItem>("/api/balance/calculate", "POST", body),
};

/** Riusa l'ingrediente se esiste già (il nome è univoco), altrimenti lo crea. */
export async function ensureIngredient(name: string, isDefault = false): Promise<Ingredient> {
  const found = (await api.ingredients()).find(
    (i) => i.name.trim().toLowerCase() === name.trim().toLowerCase()
  );
  if (!found) return api.addIngredient({ name, default: isDefault });
  if (isDefault && !found.default) await api.updateIngredient(found.id, { default: true });
  return found;
}

/** Aggiunge alla lista; se l'ingrediente c'è già con la stessa unità somma le quantità. */
export async function addToList(
  list: ShoppingList,
  ing: { id: number; name: string },
  quantity: number,
  unit: Unit,
  isDefault: boolean
) {
  const ex = list.items.find((i) => i.ingredientId === ing.id);
  if (!ex) return api.addItem(list.id, ing.id, { quantity, unit, isDefault });
  if (ex.unit !== unit) {
    throw new Error(`${ing.name} è già in lista in ${ex.unit}: usa la stessa unità`);
  }
  return api.updateItem(list.id, ing.id, {
    quantity: ex.quantity + quantity,
    unit,
    isDefault: ex.isDefault || isDefault,
    checked: false,
  });
}
