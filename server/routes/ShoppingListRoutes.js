/**
 * @fileoverview Express router defining endpoints for Meals, Ingredients, and Shopping List.
 * @module routes/ShoppingRoutes
 */

import express from "express";
import { body, param, query } from "express-validator";
import { validatorRequestError } from "../errors/ErrorHandler.js";
import {
  generateShoppingList
} from "../controller/ShoppingController.js";

export const router = express.Router();

//TODO implement whenerever it is needed to insert more than one list

// /**
//  * GET /shopping/list
//  * Retrieves all shopping list.
//  */

// router.get("/list", (req, res, next) => {
//   getAllShopping(req.query)
//     .then((result) => res.json({ success: true, data: result }))
//     .catch((err) => next(err));
// });


// /**
//  * GET /shopping/list/:id
//  * Retrieves a single shopping by ID.
//  */
// router.get(
//   "/list/:id",
//   param("id").isInt().withMessage("Meal ID must be an integer"),
//   validatorRequestError,
//   (req, res, next) => {
//     getSingleShopping(req.params.id)
//       .then((result) => res.json({ success: true, data: result }))
//       .catch((err) => next(err));
//   }
// );

router.post(
  "/list/default/generate",
  (req, res, next) => {
    generateShoppingList()
      .then((result) => res.json({ success: true, data: result }))
      .catch((err) => next(err));
  }
);





// // ==========================================
// // Shopping List Endpoints
// // ==========================================

// /**
//  * GET /shopping/cart
//  * Retrieves the shopping list.
//  */
// router.get("/cart", (req, res, next) => {
//   getShoppingList()
//     .then((result) => res.json({ success: true, data: result }))
//     .catch((err) => next(err));
// });

// /**
//  * POST /shopping/cart
//  * Adds an item to the shopping list.
//  */
// router.post(
//   "/cart",
//   body("name").isString().trim().notEmpty().withMessage("Shopping item name is required"),
//   body("quantity").optional().isFloat({ min: 0 }),
//   body("unit").optional().isString(),
//   validatorRequestError,
//   (req, res, next) => {
//     addToShoppingList(req.body)
//       .then((result) => res.status(201).json({ success: true, data: result }))
//       .catch((err) => next(err));
//   }
// );

// /**
//  * DELETE /shopping/cart/:id
//  * Removes an item from the shopping list.
//  */
// router.delete(
//   "/cart/:id",
//   param("id").isInt().withMessage("ID must be an integer"),
//   validatorRequestError,
//   (req, res, next) => {
//     removeFromShoppingList(req.params.id)
//       .then((result) => res.json({ success: true, data: result }))
//       .catch((err) => next(err));
//   }
// );


// /**
//  * PUT /shopping/ingredient/:id/default
//  * Make ingredient default or not
//  */
// router.put(
//   "/cart/:id",
//   param("id").isInt().withMessage("ID must be an integer"),
//   validatorRequestError,
//   (req, res, next) => {
//     removeFromShoppingList(req.params.id)
//       .then((result) => res.json({ success: true, data: result }))
//       .catch((err) => next(err));
//   }
// );


export default router;