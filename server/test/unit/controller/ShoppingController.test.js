/**
 * @fileoverview Unit tests for ShoppingController (Meals + Shopping List)
 */
import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@server/util/Logger.js", () => ({
  logger: { error: vi.fn(), info: vi.fn(), debug: vi.fn(), warn: vi.fn() },
}));

// Use vi.hoisted() for the Gemini mock fn to avoid hoisting issues
const { mockInteractWithGemini } = vi.hoisted(() => ({
  mockInteractWithGemini: vi.fn(),
}));

vi.mock("@server/external/ShoppingGeminiService.js", () => ({
  interactWithGemini: mockInteractWithGemini,
}));

vi.mock("@server/model/Meal.js", () => ({
  default: {
    findAll: vi.fn(),
    findByPk: vi.fn(),
    findOne: vi.fn(),
    create: vi.fn(),
  },
}));

vi.mock("@server/model/Ingredient.js", () => ({
  default: {
    findAll: vi.fn(),
    findByPk: vi.fn(),
    findOne: vi.fn(),
    bulkCreate: vi.fn(),
  },
}));

vi.mock("@server/model/Shopping.js", () => ({
  default: {
    findAll: vi.fn(),
    findByPk: vi.fn(),
    findOne: vi.fn(),
    create: vi.fn(),
  },
}));

import Meal from "@server/model/Meal.js";
import Ingredient from "@server/model/Ingredient.js";
import Shopping from "@server/model/Shopping.js";
import {
  getAllMeals,
  getSingleMeal,
  insertMeal,
  updateMeal,
  deleteMeal,
  addToShoppingList,
  removeFromShoppingList,
  getAllShopping,
  getSingleShopping,
} from "@server/controller/ShoppingController.js";
import { AlreadyExistsError, NotFoundError, ValidationError } from "@server/errors/ServerError.js";

const mockMealBase = {
  id: 1,
  name: "Carbonara",
};
const mealWithIngredients = { ...mockMealBase, Ingredients: [{ id: 10, name: "Egg" }] };

// ==========================================
// getAllMeals
// ==========================================
describe("getAllMeals", () => {
  beforeEach(() => vi.clearAllMocks());

  it("should return all meals", async () => {
    Meal.findAll.mockResolvedValue([mealWithIngredients]);
    const result = await getAllMeals();
    expect(result).toEqual([mealWithIngredients]);
  });

  it("should propagate DB errors", async () => {
    Meal.findAll.mockRejectedValue(new Error("DB error"));
    await expect(getAllMeals()).rejects.toThrow("DB error");
  });
});

// ==========================================
// getSingleMeal
// ==========================================
describe("getSingleMeal", () => {
  beforeEach(() => vi.clearAllMocks());

  it("should return the meal by ID", async () => {
    Meal.findByPk.mockResolvedValue(mealWithIngredients);
    const result = await getSingleMeal(1);
    expect(result).toEqual(mealWithIngredients);
  });

  it("should throw NotFoundError when meal does not exist", async () => {
    Meal.findByPk.mockResolvedValue(null);
    await expect(getSingleMeal(999)).rejects.toThrow(NotFoundError);
    await expect(getSingleMeal(999)).rejects.toThrow("Meal with id 999 not found");
  });

  it("should propagate DB errors", async () => {
    Meal.findByPk.mockRejectedValue(new Error("DB read error"));
    await expect(getSingleMeal(1)).rejects.toThrow("DB read error");
  });
});

// ==========================================
// insertMeal
// ==========================================
describe("insertMeal", () => {
  beforeEach(() => vi.clearAllMocks());

  it("should throw ValidationError when name is missing", async () => {
    await expect(insertMeal({})).rejects.toThrow(ValidationError);
  });

  it("should throw ValidationError when mealData is null", async () => {
    await expect(insertMeal(null)).rejects.toThrow(ValidationError);
  });

  it("should throw AlreadyExistsError when meal with same name exists", async () => {
    Meal.findOne.mockResolvedValue(mockMealBase);
    await expect(insertMeal({ name: "Carbonara" })).rejects.toThrow(AlreadyExistsError);
  });

  it("should create meal with new ingredients only", async () => {
    Meal.findOne.mockResolvedValue(null);
    Ingredient.findAll.mockResolvedValue([]);

    const geminiResponse = {
      name: "Carbonara",
      description: "Italian classic",
      newIngredients: [{ name: "Egg", kcal: 70, protein: 6, fat: 5, carbs: 0 }],
      kcal: 600, protein: 25, fat: 30, carbs: 55, preparation: "Cook", cookingTime: 25,
    };
    mockInteractWithGemini.mockResolvedValue(geminiResponse);

    const addIngredientsMock = vi.fn();
    const createdMeal = { ...mockMealBase, addIngredients: addIngredientsMock };
    Meal.create.mockResolvedValue(createdMeal);
    Ingredient.bulkCreate.mockResolvedValue([{ id: 10, name: "Egg" }]);
    Meal.findByPk.mockResolvedValue(mealWithIngredients);

    const result = await insertMeal({ name: "Carbonara" });
    expect(result).toEqual(mealWithIngredients);
    expect(Meal.create).toHaveBeenCalledOnce();
    expect(addIngredientsMock).toHaveBeenCalledOnce();
  });

  it("should associate registered ingredients found in DB", async () => {
    Meal.findOne.mockResolvedValue(null);
    const registeredIngredient = { id: 5, name: "Egg" };
    Ingredient.findAll.mockResolvedValue([registeredIngredient]);

    const geminiResponse = {
      name: "Carbonara", description: "d", newIngredients: [],
      kcal: 600, protein: 25, fat: 30, carbs: 55, preparation: "Cook", cookingTime: 20,
    };
    mockInteractWithGemini.mockResolvedValue(geminiResponse);

    const addIngredientsMock = vi.fn();
    const createdMeal = { ...mockMealBase, addIngredients: addIngredientsMock };
    Meal.create.mockResolvedValue(createdMeal);
    Ingredient.bulkCreate.mockResolvedValue([]);
    Meal.findByPk.mockResolvedValue(mealWithIngredients);

    await insertMeal({ name: "Carbonara", ingredients: ["Egg"] });
    expect(addIngredientsMock).toHaveBeenCalledWith([registeredIngredient]);
  });

  it("should NOT call addIngredients when no ingredients at all", async () => {
    Meal.findOne.mockResolvedValue(null);
    Ingredient.findAll.mockResolvedValue([]);

    const geminiResponse = {
      name: "Carbonara", description: "d", newIngredients: [],
      kcal: 100, protein: 10, fat: 5, carbs: 10, preparation: "Cook", cookingTime: 10,
    };
    mockInteractWithGemini.mockResolvedValue(geminiResponse);

    const addIngredientsMock = vi.fn();
    const createdMeal = { ...mockMealBase, addIngredients: addIngredientsMock };
    Meal.create.mockResolvedValue(createdMeal);
    Ingredient.bulkCreate.mockResolvedValue([]);
    Meal.findByPk.mockResolvedValue(mealWithIngredients);

    await insertMeal({ name: "Carbonara" });
    expect(addIngredientsMock).not.toHaveBeenCalled();
  });

  it("should use defaults when gemini returns null/undefined numeric fields", async () => {
    Meal.findOne.mockResolvedValue(null);
    Ingredient.findAll.mockResolvedValue([]);

    // Gemini response with missing/falsy numeric fields → triggers the || 0 / || "" branches
    const geminiResponse = {
      name: "Carbonara",
      description: null,
      newIngredients: null,   // triggers !newIngredients branch in saveNewIngredients
      kcal: null,
      protein: undefined,
      fat: 0,
      carbs: null,
      preparation: null,
      cookingTime: null,
    };
    mockInteractWithGemini.mockResolvedValue(geminiResponse);

    const addIngredientsMock = vi.fn();
    const createdMeal = { ...mockMealBase, addIngredients: addIngredientsMock };
    Meal.create.mockResolvedValue(createdMeal);
    Meal.findByPk.mockResolvedValue(mealWithIngredients);

    const result = await insertMeal({ name: "Carbonara" });
    expect(result).toEqual(mealWithIngredients);
    // saveMeal should have been called with zeros and empty strings
    expect(Meal.create).toHaveBeenCalledWith(
      expect.objectContaining({
        description: "",
        kcal: 0,
        protein: 0,
        fat: 0,
        carbs: 0,
        preparation: "",
        cookingTime: 0,
      })
    );
  });

  it("should handle ingredients as objects with .name (not plain strings)", async () => {
    Meal.findOne.mockResolvedValue(null);
    const registeredIngredient = { id: 5, name: "Egg" };
    Ingredient.findAll.mockResolvedValue([registeredIngredient]);

    const geminiResponse = {
      name: "Frittata", description: "Egg dish", newIngredients: [],
      kcal: 200, protein: 14, fat: 12, carbs: 2, preparation: "Cook eggs", cookingTime: 10,
    };
    mockInteractWithGemini.mockResolvedValue(geminiResponse);

    const addIngredientsMock = vi.fn();
    const createdMeal = { ...mockMealBase, addIngredients: addIngredientsMock };
    Meal.create.mockResolvedValue(createdMeal);
    Ingredient.bulkCreate.mockResolvedValue([]);
    Meal.findByPk.mockResolvedValue(mealWithIngredients);

    // Pass ingredient as object {name: "Egg"} instead of plain string → covers typeof branch
    await insertMeal({ name: "Frittata", ingredients: [{ name: "Egg" }] });
    expect(addIngredientsMock).toHaveBeenCalledWith([registeredIngredient]);
  });

  it("should default kcal/protein/fat/carbs to 0 for new ingredients missing those fields", async () => {
    Meal.findOne.mockResolvedValue(null);
    Ingredient.findAll.mockResolvedValue([]);

    const geminiResponse = {
      name: "SimpleStew",
      description: "A stew",
      // newIngredients with missing numeric fields → triggers || 0 branches in saveNewIngredients
      newIngredients: [{ name: "Mystery Herb" }],
      kcal: 200, protein: 10, fat: 5, carbs: 20, preparation: "Cook", cookingTime: 30,
    };
    mockInteractWithGemini.mockResolvedValue(geminiResponse);

    const addIngredientsMock = vi.fn();
    const createdMeal = { ...mockMealBase, addIngredients: addIngredientsMock };
    Meal.create.mockResolvedValue(createdMeal);
    Ingredient.bulkCreate.mockResolvedValue([{ id: 20, name: "Mystery Herb" }]);
    Meal.findByPk.mockResolvedValue(mealWithIngredients);

    await insertMeal({ name: "SimpleStew" });

    expect(Ingredient.bulkCreate).toHaveBeenCalledWith(
      [{ name: "Mystery Herb", kcal: 0, protein: 0, fat: 0, carbs: 0 }],
      { ignoreDuplicates: true }
    );
  });
});

// ==========================================
// updateMeal
// ==========================================
describe("updateMeal", () => {
  beforeEach(() => vi.clearAllMocks());

  it("should throw NotFoundError when meal not found", async () => {
    Meal.findByPk.mockResolvedValueOnce(null);
    await expect(updateMeal(999, {})).rejects.toThrow(NotFoundError);
  });

  it("should update and return the meal", async () => {
    const updateMock = vi.fn().mockResolvedValue(undefined);
    const updatableMeal = { ...mockMealBase, update: updateMock };
    Meal.findByPk
      .mockResolvedValueOnce(updatableMeal)
      .mockResolvedValueOnce(mealWithIngredients);
    const result = await updateMeal(1, { name: "New Name" });
    expect(updateMock).toHaveBeenCalledWith({ name: "New Name" });
    expect(result).toEqual(mealWithIngredients);
  });

  it("should propagate update errors", async () => {
    const badMeal = { ...mockMealBase, update: vi.fn().mockRejectedValue(new Error("Update failed")) };
    Meal.findByPk.mockResolvedValue(badMeal);
    await expect(updateMeal(1, {})).rejects.toThrow("Update failed");
  });
});

// ==========================================
// deleteMeal
// ==========================================
describe("deleteMeal", () => {
  beforeEach(() => vi.clearAllMocks());

  it("should throw NotFoundError when meal not found", async () => {
    Meal.findByPk.mockResolvedValue(null);
    await expect(deleteMeal(999)).rejects.toThrow(NotFoundError);
  });

  it("should delete and return confirmation", async () => {
    const destroyMock = vi.fn().mockResolvedValue(undefined);
    const deletableMeal = { ...mockMealBase, destroy: destroyMock };
    Meal.findByPk.mockResolvedValue(deletableMeal);
    const result = await deleteMeal(1);
    expect(destroyMock).toHaveBeenCalledOnce();
    expect(result).toEqual({ message: "Meal with id 1 deleted successfully" });
  });

  it("should propagate destroy errors", async () => {
    const badMeal = { ...mockMealBase, destroy: vi.fn().mockRejectedValue(new Error("Destroy failed")) };
    Meal.findByPk.mockResolvedValue(badMeal);
    await expect(deleteMeal(1)).rejects.toThrow("Destroy failed");
  });
});

// ==========================================
// addToShoppingList
// ==========================================
describe("addToShoppingList", () => {
  beforeEach(() => vi.clearAllMocks());

  it("should throw ValidationError when name is missing", async () => {
    await expect(addToShoppingList({})).rejects.toThrow(ValidationError);
  });

  it("should throw ValidationError when itemData is null", async () => {
    await expect(addToShoppingList(null)).rejects.toThrow(ValidationError);
  });

  it("should create and return shopping item", async () => {
    const newItem = { id: 1, name: "Tomato", quantity: 2, unit: "kg" };
    Shopping.create.mockResolvedValue(newItem);
    const result = await addToShoppingList({ name: "Tomato", quantity: 2, unit: "kg" });
    expect(result).toEqual(newItem);
  });

  it("should propagate create errors", async () => {
    Shopping.create.mockRejectedValue(new Error("Insert failed"));
    await expect(addToShoppingList({ name: "Tomato" })).rejects.toThrow("Insert failed");
  });
});

// ==========================================
// removeFromShoppingList
// ==========================================
describe("removeFromShoppingList", () => {
  beforeEach(() => vi.clearAllMocks());

  it("should throw NotFoundError when item not found", async () => {
    Shopping.findByPk.mockResolvedValue(null);
    await expect(removeFromShoppingList(999)).rejects.toThrow(NotFoundError);
    await expect(removeFromShoppingList(999)).rejects.toThrow("Shopping item with id 999 not found");
  });

  it("should destroy and return confirmation", async () => {
    const destroyMock = vi.fn().mockResolvedValue(undefined);
    const item = { id: 1, destroy: destroyMock };
    Shopping.findByPk.mockResolvedValue(item);
    const result = await removeFromShoppingList(1);
    expect(destroyMock).toHaveBeenCalledOnce();
    expect(result).toEqual({ message: "Shopping item with id 1 removed successfully" });
  });

  it("should propagate destroy errors", async () => {
    const item = { id: 1, destroy: vi.fn().mockRejectedValue(new Error("Delete failed")) };
    Shopping.findByPk.mockResolvedValue(item);
    await expect(removeFromShoppingList(1)).rejects.toThrow("Delete failed");
  });
});

// ==========================================
// getAllShopping
// ==========================================
describe("getAllShopping", () => {
  beforeEach(() => vi.clearAllMocks());

  it("should return all shopping list items", async () => {
    const items = [{ id: 1, name: "Milk" }];
    Shopping.findAll.mockResolvedValue(items);
    const result = await getAllShopping();
    expect(result).toEqual(items);
  });

  it("should pass filters to findAll", async () => {
    Shopping.findAll.mockResolvedValue([]);
    await getAllShopping({ name: "Milk" });
    expect(Shopping.findAll).toHaveBeenCalledWith({ where: { name: "Milk" } });
  });

  it("should propagate DB errors", async () => {
    Shopping.findAll.mockRejectedValue(new Error("DB error"));
    await expect(getAllShopping()).rejects.toThrow("DB error");
  });
});

// ==========================================
// getSingleShopping
// ==========================================
describe("getSingleShopping", () => {
  beforeEach(() => vi.clearAllMocks());

  it("should return the shopping item by ID", async () => {
    const item = { id: 1, name: "Milk" };
    Shopping.findOne.mockResolvedValue(item);
    const result = await getSingleShopping(1);
    expect(result).toEqual(item);
  });

  it("should propagate DB errors", async () => {
    Shopping.findOne.mockRejectedValue(new Error("DB error"));
    await expect(getSingleShopping(1)).rejects.toThrow("DB error");
  });
});
