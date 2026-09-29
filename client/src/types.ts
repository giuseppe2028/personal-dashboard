export type Unit = "g" | "pz";
export interface Shopping { id: number; name: string; quantity: number | null; unit: Unit; isDefault: boolean; checked: boolean }
export interface Ingredient { id: number; name: string; default: boolean }
export interface MealIngredient { ingredientId?: number; name: string; quantity: number; unit: Unit }
export interface Meal { id: number; name: string; description: string | null; ingredients: MealIngredient[] }
