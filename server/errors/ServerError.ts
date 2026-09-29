/**
 * @fileoverview Custom application error classes for standardized HTTP error handling.
 * @module errors/ServerError
 */

/**
 * Base class for operational application errors.
 */
export class AppError extends Error {
  statusCode: number;
  isOperational: boolean;
  /**
   * Dettagli aggiuntivi opzionali (usati concretamente solo da ValidationError,
   * ma dichiarati qui per permettere un accesso uniforme come nell'originale JS,
   * dove `err.details` viene letto da ErrorHandler.js indipendentemente dalla
   * sottoclasse effettiva).
   */
  details?: unknown[];

  /**
   * Creates an instance of AppError.
   * @param message - Descriptive error message.
   * @param statusCode - HTTP status code associated with the error.
   * @param isOperational - Indicates if the error is known/operational.
   */
  constructor(message: string, statusCode = 500, isOperational = true) {
    super(message);
    this.name = this.constructor.name;
    this.statusCode = statusCode;
    this.isOperational = isOperational;
    Error.captureStackTrace(this, this.constructor);
  }
}

/**
 * Error thrown when a requested resource is not found (HTTP 404).
 */
export class NotFoundError extends AppError {
  constructor(message = "No elements found") {
    super(message, 404);
  }
}

/**
 * Error thrown when a resource already exists (HTTP 409 Conflict).
 */
export class AlreadyExistsError extends AppError {
  constructor(message = "Element already exists") {
    super(message, 409);
  }
}

/**
 * Error thrown when request data fails validation (HTTP 400 Bad Request).
 */
export class ValidationError extends AppError {
  constructor(message = "Invalid input data", details: unknown[] = []) {
    super(message, 400);
    this.details = details;
  }
}

/**
 * Error thrown when an external API or service fails (HTTP 502 Bad Gateway).
 */
export class ExternalServiceError extends AppError {
  constructor(message = "External service error") {
    super(message, 502);
  }
}

/**
 * Generic Error
 *
 * NOTE: nell'originale il JSDoc dichiara il default come
 * "GenericError service error", ma il valore di default effettivo del
 * parametro nel codice è "External service error" (incoerenza preesistente
 * tra commento e implementazione). Riprodotta identica qui, senza correggerla.
 */
export class GenericError extends AppError {
  constructor(message = "External service error") {
    super(message, 500);
  }
}