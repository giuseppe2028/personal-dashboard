/**
 * @fileoverview Express router defining endpoints for Meals, Ingredients, and Shopping List.
 * @module routes/ShoppingRoutes
 */

import express, { type Request, type Response, type NextFunction } from "express";
import { body, param, query } from "express-validator";
import { validatorRequestError } from "../errors/ErrorHandler.ts";
import {
  getAllShopping,
  getSingleShopping,
  insertIngredientToShoppingList,
  createShoppingList,
  deleteList,
  deleteListIngredientFromList,
  modifyListIngredientFromList
} from "../controller/ShoppingController.ts"
export const router = express.Router();

//TODO implement whenerever it is needed to insert more than one list

/**
 * GET /shopping/list
 * Retrieves all shopping list.
 */

router.get("/list", (req: Request, res: Response, next: NextFunction) => {
  getAllShopping(req.query)
    .then((result) => res.json({ success: true, data: result }))
    .catch((err) => next(err));
});


/**
 * POST /shopping/list
 * create a shopping list.
 */

router.post("/list", 
   
  (req: Request, res: Response, next: NextFunction) => {
  createShoppingList(req.body)
    .then((result) => res.json({ success: true, data: result }))
    .catch((err) => next(err));
});


/**
 * GET /shopping/list/:id
 * Retrieves a single shopping by ID.
 */
router.get(
  "/list/:id",
  param("id").isInt().withMessage("Meal ID must be an integer"),
  validatorRequestError,
  (req: Request, res: Response, next: NextFunction) => {
    getSingleShopping(req.params.id)
      .then((result) => res.json({ success: true, data: result }))
      .catch((err) => next(err));
  }
);

/**
 * POST /shopping/list/:id
 * Aggiungi un elemneto alla shoppinglist
 */

router.post(
  "/list/:id/ingredients",
  param("id").isInt().withMessage("List ID must be an integer"),
  validatorRequestError,
  (req: Request, res: Response, next: NextFunction) => {
    insertIngredientToShoppingList(req.params.id, req.body)
      .then((result) => res.json({ success: true, data: result }))
      .catch((err) => next(err));
  }
);


/**
 * DELETE /shopping/list/:id
 * elimina una lista
 */

router.delete(
  "/list/:id",
  param("id").isInt().withMessage("List ID must be an integer"),
  validatorRequestError,
  (req: Request, res: Response, next: NextFunction) => {
    deleteList(req.params.id)
      .then((result) => res.json({ success: true, data: result }))
      .catch((err) => next(err));
  }
);


/**
 * DELETE /shopping/list/:id/ingredients/:ingredientId
 * elimina una lista
 */

router.delete(
  "/list/:id/ingredients/:ingredientId",
  param("id").isInt().withMessage("Ingredient ID must be an integer"),
  validatorRequestError,
  (req: Request, res: Response, next: NextFunction) => {
    deleteListIngredientFromList(req.params.id,req.params.ingredientId)
      .then((result) => res.json({ success: true, data: result }))
      .catch((err) => next(err));
  }
);


/**
 * PUT /shopping/list/:id/ingredients/:ingredientId
 * modify element of a list
 */

router.put(
  "/list/:id/ingredients/:ingredientId",
  param("id").isInt().withMessage("List ID must be an integer"),
  param("ingredientId").isInt().withMessage("Ingredient ID must be an integer"),
  validatorRequestError,
  (req: Request, res: Response, next: NextFunction) => {
    modifyListIngredientFromList(req.params.id,req.params.ingredientId,req.body)
      .then((result) => res.json({ success: true, data: result }))
      .catch((err) => next(err));
  }
);


export default router;