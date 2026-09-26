/**
 * @fileoverview Unit tests for IngredientController
 */
import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@server/util/Logger.js", () => ({
  logger: { error: vi.fn(), info: vi.fn(), debug: vi.fn(), warn: vi.fn() },
}));

// Mock Ingredient model
const mockIngredient = {
  id: 1,
  name: "Tomato",
  kcal: 18,
  protein: 0.9,
  fat: 0.2,
  carbs: 3.9,
  update: vi.fn(),
  destroy: vi.fn(),
};

vi.mock("@server/model/Ingredient.js", () => ({
  default: {
    findAll: vi.fn(),
    findByPk: vi.fn(),
    findOne: vi.fn(),
    create: vi.fn(),
  },
}));

import Ingredient from "@server/model/Ingredient.js";
import {
  getAllIngredients,
  getSingleIngredient,
  insertIngredient,
  updateIngredient,
  deleteIngredient,
} from "@server/controller/IngredientController.js";
import { AlreadyExistsError, NotFoundError, ValidationError } from "@server/errors/ServerError.js";

describe("getAllIngredients", () => {
  beforeEach(() => vi.clearAllMocks());

  it("should return all ingredients", async () => {
    Ingredient.findAll.mockResolvedValue([mockIngredient]);
    const result = await getAllIngredients();
    expect(result).toEqual([mockIngredient]);
    expect(Ingredient.findAll).toHaveBeenCalledWith({ where: {} });
  });

  it("should pass filters to findAll", async () => {
    Ingredient.findAll.mockResolvedValue([]);
    await getAllIngredients({ name: "Tomato" });
    expect(Ingredient.findAll).toHaveBeenCalledWith({ where: { name: "Tomato" } });
  });

  it("should propagate errors from findAll", async () => {
    Ingredient.findAll.mockRejectedValue(new Error("DB error"));
    await expect(getAllIngredients()).rejects.toThrow("DB error");
  });
});

describe("getSingleIngredient", () => {
  beforeEach(() => vi.clearAllMocks());

  it("should return the ingredient by primary key", async () => {
    Ingredient.findByPk.mockResolvedValue(mockIngredient);
    const result = await getSingleIngredient(1);
    expect(result).toEqual(mockIngredient);
    expect(Ingredient.findByPk).toHaveBeenCalledWith(1);
  });

  it("should return null when not found", async () => {
    Ingredient.findByPk.mockResolvedValue(null);
    const result = await getSingleIngredient(999);
    expect(result).toBeNull();
  });

  it("should propagate errors from findByPk", async () => {
    Ingredient.findByPk.mockRejectedValue(new Error("DB error"));
    await expect(getSingleIngredient(1)).rejects.toThrow("DB error");
  });
});

describe("insertIngredient", () => {
  beforeEach(() => vi.clearAllMocks());

  it("should throw ValidationError when name is missing", async () => {
    await expect(insertIngredient({})).rejects.toThrow(ValidationError);
  });

  it("should throw ValidationError when ingredientData is null", async () => {
    await expect(insertIngredient(null)).rejects.toThrow(ValidationError);
  });

  it("should throw AlreadyExistsError when ingredient already exists", async () => {
    Ingredient.findOne.mockResolvedValue(mockIngredient);
    await expect(insertIngredient({ name: "Tomato" })).rejects.toThrow(AlreadyExistsError);
    await expect(insertIngredient({ name: "Tomato" })).rejects.toThrow("Ingredient 'Tomato' already exists");
  });

  it("should create and return new ingredient", async () => {
    Ingredient.findOne.mockResolvedValue(null);
    Ingredient.create.mockResolvedValue(mockIngredient);
    const result = await insertIngredient({ name: "Tomato", kcal: 18 });
    expect(result).toEqual(mockIngredient);
    expect(Ingredient.create).toHaveBeenCalledWith(expect.objectContaining({ name: "Tomato", default: true }));
  });

  it("should propagate DB errors on create", async () => {
    Ingredient.findOne.mockResolvedValue(null);
    Ingredient.create.mockRejectedValue(new Error("DB write error"));
    await expect(insertIngredient({ name: "Tomato" })).rejects.toThrow("DB write error");
  });
});

describe("updateIngredient", () => {
  beforeEach(() => vi.clearAllMocks());

  it("should throw NotFoundError when ingredient does not exist", async () => {
    Ingredient.findByPk.mockResolvedValue(null);
    await expect(updateIngredient(999, { kcal: 10 })).rejects.toThrow(NotFoundError);
    await expect(updateIngredient(999, { kcal: 10 })).rejects.toThrow("Ingredient with id 999 not found");
  });

  it("should update and return the ingredient", async () => {
    const updatableIngredient = { ...mockIngredient, update: vi.fn().mockResolvedValue(undefined) };
    Ingredient.findByPk.mockResolvedValue(updatableIngredient);
    const result = await updateIngredient(1, { kcal: 25 });
    expect(updatableIngredient.update).toHaveBeenCalledWith({ kcal: 25 });
    expect(result).toEqual(updatableIngredient);
  });

  it("should propagate errors from update()", async () => {
    const badIngredient = { ...mockIngredient, update: vi.fn().mockRejectedValue(new Error("Update failed")) };
    Ingredient.findByPk.mockResolvedValue(badIngredient);
    await expect(updateIngredient(1, {})).rejects.toThrow("Update failed");
  });
});

describe("deleteIngredient", () => {
  beforeEach(() => vi.clearAllMocks());

  it("should throw NotFoundError when ingredient does not exist", async () => {
    Ingredient.findByPk.mockResolvedValue(null);
    await expect(deleteIngredient(999)).rejects.toThrow(NotFoundError);
  });

  it("should delete and return confirmation message", async () => {
    const deletableIngredient = { ...mockIngredient, destroy: vi.fn().mockResolvedValue(undefined) };
    Ingredient.findByPk.mockResolvedValue(deletableIngredient);
    const result = await deleteIngredient(1);
    expect(deletableIngredient.destroy).toHaveBeenCalledOnce();
    expect(result).toEqual({ message: "Ingredient with id 1 deleted successfully" });
  });

  it("should propagate errors from destroy()", async () => {
    const badIngredient = { ...mockIngredient, destroy: vi.fn().mockRejectedValue(new Error("Delete failed")) };
    Ingredient.findByPk.mockResolvedValue(badIngredient);
    await expect(deleteIngredient(1)).rejects.toThrow("Delete failed");
  });
});

