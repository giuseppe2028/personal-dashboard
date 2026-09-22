/**
 * @fileoverview Express router defining endpoints for Meals, Ingredients, and Shopping List.
 * @module routes/ShoppingRoutes
 */

import express from "express";
import { body, param, query } from "express-validator";
import { validatorRequestError } from "../errors/ErrorHandler.js";
import {
  getAllMeals,
  getSingleMeal,
  insertMeal,
  updateMeal,
  deleteMeal,
  getAllIngredients,
  insertIngredient,
  updateIngredient,
  deleteIngredient,
  getShoppingList,
  addToShoppingList,
  removeFromShoppingList,
} from "../controller/ShoppingController.js";

export const router = express.Router();

// ==========================================
// Meal Endpoints
// ==========================================

/**
 * GET /shopping/list
 * Retrieves all meals.
 */
router.get("/list", (req, res, next) => {
  getAllMeals(req.query)
    .then((result) => res.json({ success: true, data: result }))
    .catch((err) => next(err));
});

/**
 * GET /shopping/list/:id
 * Retrieves a single meal by ID.
 */
router.get(
  "/list/:id",
  param("id").isInt().withMessage("Meal ID must be an integer"),
  validatorRequestError,
  (req, res, next) => {
    getSingleMeal(req.params.id)
      .then((result) => res.json({ success: true, data: result }))
      .catch((err) => next(err));
  }
);

/**
 * POST /shopping/meal
 * Creates or enriches a meal using Gemini AI.
 */
router.post(
  "/meal",
  body("name").isString().trim().notEmpty().withMessage("Meal name is required"),
  body("description").optional().isString(),
  body("ingredients").optional().isArray().withMessage("Ingredients must be an array"),
  validatorRequestError,
  (req, res, next) => {
    insertMeal(req.body)
      .then((result) => res.status(201).json({ success: true, data: result }))
      .catch((err) => next(err));
  }
);

/**
 * PUT /shopping/meal/:id
 * Updates an existing meal.
 */
router.put(
  "/meal/:id",
  param("id").isInt().withMessage("Meal ID must be an integer"),
  validatorRequestError,
  (req, res, next) => {
    updateMeal(req.params.id, req.body)
      .then((result) => res.json({ success: true, data: result }))
      .catch((err) => next(err));
  }
);

/**
 * DELETE /shopping/meal/:id
 * Deletes a meal by ID.
 */
router.delete(
  "/meal/:id",
  param("id").isInt().withMessage("Meal ID must be an integer"),
  validatorRequestError,
  (req, res, next) => {
    deleteMeal(req.params.id)
      .then((result) => res.json({ success: true, data: result }))
      .catch((err) => next(err));
  }
);

// ==========================================
// Ingredient Endpoints
// ==========================================

/**
 * GET /shopping/ingredients
 * Retrieves all registered ingredients.
 */
router.get("/ingredients", (req, res, next) => {
  getAllIngredients(req.query)
    .then((result) => res.json({ success: true, data: result }))
    .catch((err) => next(err));
});

/**
 * POST /shopping/ingredient
 * Registers a new ingredient.
 */
router.post(
  "/ingredient",
  body("name").isString().trim().notEmpty().withMessage("Ingredient name is required"),
  body("kcal").optional().isFloat({ min: 0 }).withMessage("kcal must be a positive number"),
  body("protein").optional().isFloat({ min: 0 }).withMessage("protein must be a positive number"),
  body("fat").optional().isFloat({ min: 0 }).withMessage("fat must be a positive number"),
  body("carbs").optional().isFloat({ min: 0 }).withMessage("carbs must be a positive number"),
  validatorRequestError,
  (req, res, next) => {
    insertIngredient(req.body)
      .then((result) => res.status(201).json({ success: true, data: result }))
      .catch((err) => next(err));
  }
);

/**
 * PUT /shopping/ingredient/:id
 * Updates an ingredient.
 */
router.put(
  "/ingredient/:id",
  param("id").isInt().withMessage("Ingredient ID must be an integer"),
  validatorRequestError,
  (req, res, next) => {
    updateIngredient(req.params.id, req.body)
      .then((result) => res.json({ success: true, data: result }))
      .catch((err) => next(err));
  }
);

/**
 * DELETE /shopping/ingredient/:id
 * Deletes an ingredient.
 */
router.delete(
  "/ingredient/:id",
  param("id").isInt().withMessage("Ingredient ID must be an integer"),
  validatorRequestError,
  (req, res, next) => {
    deleteIngredient(req.params.id)
      .then((result) => res.json({ success: true, data: result }))
      .catch((err) => next(err));
  }
);

// ==========================================
// Shopping List Endpoints
// ==========================================

/**
 * GET /shopping/cart
 * Retrieves the shopping list.
 */
router.get("/cart", (req, res, next) => {
  getShoppingList()
    .then((result) => res.json({ success: true, data: result }))
    .catch((err) => next(err));
});

/**
 * POST /shopping/cart
 * Adds an item to the shopping list.
 */
router.post(
  "/cart",
  body("name").isString().trim().notEmpty().withMessage("Shopping item name is required"),
  body("quantity").optional().isFloat({ min: 0 }),
  body("unit").optional().isString(),
  validatorRequestError,
  (req, res, next) => {
    addToShoppingList(req.body)
      .then((result) => res.status(201).json({ success: true, data: result }))
      .catch((err) => next(err));
  }
);

/**
 * DELETE /shopping/cart/:id
 * Removes an item from the shopping list.
 */
router.delete(
  "/cart/:id",
  param("id").isInt().withMessage("ID must be an integer"),
  validatorRequestError,
  (req, res, next) => {
    removeFromShoppingList(req.params.id)
      .then((result) => res.json({ success: true, data: result }))
      .catch((err) => next(err));
  }
);

export default router;