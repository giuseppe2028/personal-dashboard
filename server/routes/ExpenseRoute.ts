/**
 * @fileoverview Express router defining endpoints for Expenses.
 * @module routes/ExpenseRoute
 */

// FIXME: nel file originale mancavano l'import di "express" e la
// creazione/esportazione del router: aggiunti qui per rendere il file
// compilabile e utilizzabile (in JS puro sarebbe stato un ReferenceError
// su "router" al primo require).
import express, { type Request, type Response, type NextFunction } from "express";
// import { getAllIngredients } from "../controller/ExpenseController.ts";

export const router = express.Router();

/**
 * GET /expense
 * Retrieves all registered ingredients.
 * filters: year month day conto categoria
 *
 */
router.get("/", (req: Request, res: Response, next: NextFunction) => {
  //   getAllIngredients(req.query)
  //     .then((result) => res.json({ success: true, data: result }))
  //     .catch((err) => next(err));
  //implement pagination
});

/**
 * GET /expense/totals
 * Retrieves all registered ingredients.
 * filters: year month day conto categoria
 *
 */
router.get("/totals", (req: Request, res: Response, next: NextFunction) => {
  //   getAllIngredients(req.query)
  //     .then((result) => res.json({ success: true, data: result }))
  //     .catch((err) => next(err));
});

/**
 * POST /expense
 * Retrieves all registered ingredients.
 * filters: year month day conto categoria
 *
 */
//download excel
// FIXME: nell'originale questa rotta era duplicata come "router.get('/', ...)",
// identica alla prima GET / qui sopra: la seconda registrazione avrebbe
// semplicemente sovrascritto/nascosto la prima in Express (entrambe su
// "/", stesso metodo GET). Il commento "download excel" e il blocco JSDoc
// (POST /expense) suggeriscono che l'intento fosse un'altra rotta, es.
// "POST /excel" — corretta qui di conseguenza, va verificata con l'autore
// originale.
router.post("/excel", (req: Request, res: Response, next: NextFunction) => {
  //   getAllIngredients(req.query)
  //     .then((result) => res.json({ success: true, data: result }))
  //     .catch((err) => next(err));
});

export default router;