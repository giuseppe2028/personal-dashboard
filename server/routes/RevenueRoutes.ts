/**
 * @fileoverview Express router defining endpoints for Revenue management and Excel generation.
 * @module routes/RevenueRoutes
 */

import express, { type Request, type Response, type NextFunction } from "express";
import { body } from "express-validator";
import { validatorRequestError } from "../errors/ErrorHandler.ts";
import {
  getAllRevenues,
  insertRevenue,
  generateExcelReport,
} from "../controller/RevenueController.ts";

export const router = express.Router();

/**
 * GET /revenue/list
 * Retrieves all revenues.
 */
router.get("/list", (req: Request, res: Response, next: NextFunction) => {
  getAllRevenues(req.query)
    .then((result) => res.json({ success: true, data: result }))
    .catch((err) => next(err));
});

/**
 * POST /revenue
 * Records a new revenue entry.
 */
router.post(
  "/",
  body("title").isString().trim().notEmpty().withMessage("Revenue title is required"),
  body("amount").isFloat({ min: 0 }).withMessage("Revenue amount must be a positive number"),
  validatorRequestError,
  (req: Request, res: Response, next: NextFunction) => {
    insertRevenue(req.body)
      .then((result) => res.status(201).json({ success: true, data: result }))
      .catch((err) => next(err));
  }
);

/**
 * POST /revenue/excel/generate
 * Triggers Excel report generation.
 */
router.post("/excel/generate", (req: Request, res: Response, next: NextFunction) => {
  generateExcelReport(req.body)
    .then((result) => res.json({ success: true, data: result }))
    .catch((err) => next(err));
});

export default router;