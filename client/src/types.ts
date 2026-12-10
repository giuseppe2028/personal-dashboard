export type Unit = "g" | "pz";

export interface AuthUser {
  id: number;
  username: string;
  displayName: string;
}

export interface AuthStatus {
  initialized: boolean;
}

export interface AuthResponse {
  token: string;
  user: AuthUser;
}

export interface ListItem {
  ingredientId: number;
  name: string;
  quantity: number;
  unit: Unit;
  isDefault: boolean;
  checked: boolean;
}

export interface ShoppingList {
  id: number;
  name: string;
  createdAt?: string;
  count: number | null;
  items: ListItem[];
}

export interface Ingredient {
  id: number;
  name: string;
  kcal?: number;
  fat?: number;
  carb?: number;
  protein?: number;
  default: boolean;
}

export interface MealIngredient {
  ingredientId?: number;
  name: string;
  quantity: number;
  unit: Unit;
}

export interface Meal {
  id: number;
  name: string;
  description: string | null;
  kcal?: number;
  protein?: number;
  carb?: number;
  fat?: number;
  cookingTime?: number;
  preparation?: string;
  ingredients: MealIngredient[];
}

// ── Finanze (CashFlow & Patrimonio) ─────────────────────────────────────────

export type ContoEnum =
  | "UNICREDIT"
  | "TRADE_REPUBLIC"
  | "REVOLUT"
  | "POSTE_ITALIANE"
  | "ALTRO";

export type CategoriaContoEnum =
  | "CONTO_TITOLI"
  | "OBBLIGAZIONI"
  | "LIQUIDITA"
  | "CONTO_DEPOSITO"
  | "ALTRO";

export type CategoriaSpesaEnum =
  | "AFFITTO"
  | "UTENZE_DOMESTICHE"
  | "ABBONAMENTI"
  | "DIVERTIMENTO"
  | "SPESA"
  | "SHOPPING"
  | "BONIFICO"
  | "RIMBORSO"
  | "RISTORAZIONE"
  | "TRASPORTI"
  | "SALUTE"
  | "TECNOLOGIA"
  | "SPORT"
  | "ISTRUZIONE"
  | "ALTRO";

export type TipoMovimentoEnum = "ENTRATA" | "USCITA" | "TRASFERIMENTO";

export interface FinanceEnums {
  conti: ContoEnum[];
  categorieConto: CategoriaContoEnum[];
  categorieSpesa: CategoriaSpesaEnum[];
  tipiMovimento: TipoMovimentoEnum[];
}

export interface CashFlowItem {
  id: number;
  data: string; // YYYY-MM-DD
  conto: ContoEnum;
  esercente: string;
  importo: number;
  importoAssoluto: number;
  categoriaOriginale: CategoriaSpesaEnum;
  macroCategoria: CategoriaSpesaEnum;
  note: string | null;
  tipo: TipoMovimentoEnum;
  anno: number;
  mese: number;
}

export interface CreateCashFlowInput {
  data: string;
  conto: ContoEnum;
  esercente: string;
  importo: number;
  categoriaOriginale: CategoriaSpesaEnum;
  macroCategoria?: CategoriaSpesaEnum;
  note?: string | null;
  tipo: TipoMovimentoEnum;
}

export interface UpdateCashFlowInput {
  data?: string;
  conto?: ContoEnum;
  esercente?: string;
  importo?: number;
  categoriaOriginale?: CategoriaSpesaEnum;
  macroCategoria?: CategoriaSpesaEnum;
  note?: string | null;
  tipo?: TipoMovimentoEnum;
}

export interface PagedResponse<T> {
  data: T[];
  totalElements: number;
  page: number;
  size: number;
}

export interface CategoryTotal {
  categoria: CategoriaSpesaEnum;
  totale: number;
  count: number;
}

export interface MonthlyCashFlow {
  anno: number;
  mese: number;
  entrate: number;
  uscite: number;
  trasferimenti: number;
  netto: number;
}

export interface CashFlowSummary {
  totaleEntrate: number;
  totaleUscite: number;
  totaleTrasferimenti: number;
  saldoNetto: number;
  count: number;
  perCategoria: CategoryTotal[];
  perMese: MonthlyCashFlow[];
}

export interface CsvUploadResult {
  totalRows: number;
  filteredOut: number;
  inserted: number;
  skippedDuplicates: number;
  aiClassifiedDescriptions: number;
  cachedDescriptions: number;
  balancesUpdated: number;
}

export interface BalanceItem {
  id: number;
  data: string;
  categoria: CategoriaContoEnum;
  conto: ContoEnum;
  saldo: number;
  note: string | null;
  anno: number;
  mese: number;
}

export interface UpsertBalanceInput {
  data: string;
  categoria: CategoriaContoEnum;
  conto: ContoEnum;
  saldo: number;
  note?: string | null;
}

export interface CalculateBalanceInput {
  conto: ContoEnum;
  categoria: CategoriaContoEnum;
  data?: string | null;
  note?: string | null;
}

export interface BalanceCategorySummary {
  categoria: CategoriaContoEnum;
  totale: number;
}

export interface BalanceTrendPoint {
  anno: number;
  mese: number;
  totale: number;
  perCategoria: Partial<Record<CategoriaContoEnum, number>>;
}

export interface BalanceSummary {
  totalePatrimonio: number;
  perCategoria: BalanceCategorySummary[];
  ultimiSaldiPerConto: BalanceItem[];
  trend: BalanceTrendPoint[];
}
