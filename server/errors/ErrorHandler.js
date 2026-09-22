/**
 * @fileoverview Express middleware for request validation and global error handling.
 * @module errors/ErrorHandler
 */

import { validationResult } from "express-validator";
import { AppError } from "./ServerError.js";
import { logger } from "../util/Logger.js";

/**
 * Express middleware to validate incoming request data using express-validator.
 *
 * @param {import("express").Request} req - Express request object.
 * @param {import("express").Response} res - Express response object.
 * @param {import("express").NextFunction} next - Express next middleware function.
 * @returns {void}
 */
export const validatorRequestError = (req, res, next) => {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: "Validation failed",
      errors: errors.array(),
    });
  }

  return next();
};

/**
 * Centralized global error handling middleware for Express.
 *
 * @param {Error | AppError} err - Error caught in pipeline.
 * @param {import("express").Request} req - Express request object.
 * @param {import("express").Response} res - Express response object.
 * @param {import("express").NextFunction} _next - Express next middleware function.
 * @returns {void}
 */
export const globalErrorHandler = (err, req, res, _next) => {
  const statusCode = err instanceof AppError ? err.statusCode : 500;
  const isOperational = err instanceof AppError ? err.isOperational : false;

  logger.error(`[${req.method} ${req.originalUrl}] Error: ${err.message}`, {
    stack: err.stack,
    statusCode,
    isOperational,
    details: err.details || null,
  });

  const responsePayload = {
    success: false,
    message: err.message || "Internal server error",
    ...(err.details ? { errors: err.details } : {}),
    ...(process.env.NODE_ENV === "development" ? { stack: err.stack } : {}),
  };

  res.status(statusCode).json(responsePayload);
};