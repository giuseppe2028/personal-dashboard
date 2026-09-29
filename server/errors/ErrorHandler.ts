/**
 * @fileoverview Express middleware for request validation and global error handling.
 * @module errors/ErrorHandler
 */

import type { Request, Response, NextFunction } from "express";
import { validationResult } from "express-validator";
import { AppError } from "./ServerError.ts";
import { logger } from "../util/Logger.ts";

/**
 * Express middleware to validate incoming request data using express-validator.
 */
export const validatorRequestError = (req: Request, res: Response, next: NextFunction): void => {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    res.status(400).json({
      success: false,
      message: "Validation failed",
      errors: errors.array(),
    });
    return;
  }

  next();
};

/**
 * Centralized global error handling middleware for Express.
 */
export const globalErrorHandler = (
  err: Error | AppError,
  req: Request,
  res: Response,
  _next: NextFunction
): void => {
  const statusCode = err instanceof AppError ? err.statusCode : 500;
  const isOperational = err instanceof AppError ? err.isOperational : false;
  const details = err instanceof AppError ? err.details : undefined;

  logger.error(`[${req.method} ${req.originalUrl}] Error: ${err.message}`, {
    stack: err.stack,
    statusCode,
    isOperational,
    details: details || null,
  });

  const responsePayload = {
    success: false,
    message: err.message || "Internal server error",
    ...(details ? { errors: details } : {}),
    ...(process.env.NODE_ENV === "development" ? { stack: err.stack } : {}),
  };

  res.status(statusCode).json(responsePayload);
};