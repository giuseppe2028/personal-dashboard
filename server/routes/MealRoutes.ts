/**
 * @fileoverview Express router defining endpoints for Meals.
 * @module routes/MealRoutes
 */

import express, { type Request, type Response, type NextFunction } from "express";
import { body, param } from "express-validator";
import { validatorRequestError } from "../errors/ErrorHandler.ts";
// NOTE: import vuoto presente anche nell'originale, lasciato invariato
// (probabilmente un residuo di refactoring, non ha effetto).
import {

} from "../controller/ShoppingController.ts";

import {
  deleteMeal,
  getAllMeals,
  getSingleMeal,
  insertMeal,
  updateMeal,
} from "../controller/MealController.ts";

export const router = express.Router();

/**
 * GET /meals
 * Retrieves all meals.
 */
router.get("/", (req: Request, res: Response, next: NextFunction) => {
  getAllMeals(req.query)
    .then((result) => res.json({ success: true, data: result }))
    .catch((err) => next(err));
});

/**
 * GET /meals/:id
 * Retrieves a single meal by ID.
 */
router.get(
  "/:id",
  param("id").isInt().withMessage("Meal ID must be an integer"),
  validatorRequestError,
  (req: Request, res: Response, next: NextFunction) => {
    getSingleMeal(req.params.id)
      .then((result) => res.json({ success: true, data: result }))
      .catch((err) => next(err));
  }
);

/**
 * POST /meals
 * Creates or enriches a meal using Gemini AI.
 */
router.post(
  "/",
  body("name").isString().trim().notEmpty().withMessage("Meal name is required"),
  body("description").optional().isString(),
  body("ingredients").optional().isArray().withMessage("Ingredients must be an array"),
  validatorRequestError,
  (req: Request, res: Response, next: NextFunction) => {
    insertMeal(req.body)
      .then((result) => res.status(201).json({ success: true, data: result }))
      .catch((err) => next(err));
  }
);

/**
 * PUT /meals/:id
 * Updates an existing meal.
 */
router.put(
  "/:id",
  param("id").isInt().withMessage("Meal ID must be an integer"),
  validatorRequestError,
  (req: Request, res: Response, next: NextFunction) => {
    updateMeal(req.params.id, req.body)
      .then((result) => res.json({ success: true, data: result }))
      .catch((err) => next(err));
  }
);

/**
 * DELETE /meals/:id
 * Deletes a meal by ID.
 */
router.delete(
  "/:id",
  param("id").isInt().withMessage("Meal ID must be an integer"),
  validatorRequestError,
  (req: Request, res: Response, next: NextFunction) => {
    deleteMeal(req.params.id)
      .then((result) => res.json({ success: true, data: result }))
      .catch((err) => next(err));
  }
);

export default router;