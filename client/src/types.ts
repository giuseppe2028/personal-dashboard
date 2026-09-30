export type Unit = "g" | "pz";
export interface ListItem { ingredientId: number; name: string; quantity: number; unit: Unit; isDefault: boolean; checked: boolean }
export interface ShoppingList { id: number; name: string; createdAt: string; count: number | null; items: ListItem[] }
export interface Ingredient { id: number; name: string; default: boolean }
export interface MealIngredient { ingredientId?: number; name: string; quantity: number; unit: Unit }
export interface Meal { id: number; name: string; description: string | null; ingredients: MealIngredient[] }
