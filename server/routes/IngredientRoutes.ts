/**
 * @fileoverview Express router defining endpoints for Ingredients.
 * @module routes/IngredientRoutes
 */

import express, { type Request, type Response, type NextFunction } from "express";
import { body, param } from "express-validator";
import { validatorRequestError } from "../errors/ErrorHandler.ts";
import {
  getAllIngredients,
  getSingleIngredient,
  insertIngredient,
  updateIngredient,
  deleteIngredient,
} from "../controller/IngredientController.ts";

export const router = express.Router();

// ==========================================
// Ingredient Endpoints
// ==========================================

/**
 * GET /ingredients
 * Retrieves all registered ingredients.
 */
router.get("/", (req: Request, res: Response, next: NextFunction) => {
  getAllIngredients(req.query)
    .then((result) => res.json({ success: true, data: result }))
    .catch((err) => next(err));
});


/**
 * GET /ingredients/:id
 * Retrieves a single ingredient by ID.
 */
router.get(
  "/:id",
  param("id").isInt().withMessage("ID must be an integer"),
  validatorRequestError,
  (req: Request, res: Response, next: NextFunction) => {
    getSingleIngredient(req.params.id)
      .then((result) => res.json({ success: true, data: result }))
      .catch((err) => next(err));
  }
);

/**
 * POST /ingredients
 * Registers a new ingredient.
 */
router.post(
  "/",
  body("name").isString().trim().notEmpty().withMessage("Ingredient name is required"),
  body("kcal").optional().isFloat({ min: 0 }).withMessage("kcal must be a positive number"),
  body("protein").optional().isFloat({ min: 0 }).withMessage("protein must be a positive number"),
  body("fat").optional().isFloat({ min: 0 }).withMessage("fat must be a positive number"),
  body("carbs").optional().isFloat({ min: 0 }).withMessage("carbs must be a positive number"),
  validatorRequestError,
  (req: Request, res: Response, next: NextFunction) => {
    insertIngredient(req.body)
      .then((result) => res.status(201).json({ success: true, data: result }))
      .catch((err) => next(err));
  }
);

/**
 * PUT /ingredients/:id
 * Updates an ingredient.
 */
router.put(
  "/:id",
  param("id").isInt().withMessage("Ingredient ID must be an integer"),
  validatorRequestError,
  (req: Request, res: Response, next: NextFunction) => {
    updateIngredient(req.params.id, req.body)
      .then((result) => res.json({ success: true, data: result }))
      .catch((err) => next(err));
  }
);

/**
 * DELETE /ingredients/:id
 * Deletes an ingredient.
 */
router.delete(
  "/:id",
  param("id").isInt().withMessage("Ingredient ID must be an integer"),
  validatorRequestError,
  (req: Request, res: Response, next: NextFunction) => {
    deleteIngredient(req.params.id)
      .then((result) => res.json({ success: true, data: result }))
      .catch((err) => next(err));
  }
);

export default router;