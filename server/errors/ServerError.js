/**
 * @fileoverview Custom application error classes for standardized HTTP error handling.
 * @module errors/ServerError
 */

/**
 * Base class for operational application errors.
 * @extends Error
 */
export class AppError extends Error {
  /**
   * Creates an instance of AppError.
   * @param {string} message - Descriptive error message.
   * @param {number} [statusCode=500] - HTTP status code associated with the error.
   * @param {boolean} [isOperational=true] - Indicates if the error is known/operational.
   */
  constructor(message, statusCode = 500, isOperational = true) {
    super(message);
    this.name = this.constructor.name;
    this.statusCode = statusCode;
    this.isOperational = isOperational;
    Error.captureStackTrace(this, this.constructor);
  }
}

/**
 * Error thrown when a requested resource is not found (HTTP 404).
 * @extends AppError
 */
export class NotFoundError extends AppError {
  /**
   * @param {string} [message="No elements found"] - Custom error message.
   */
  constructor(message = "No elements found") {
    super(message, 404);
  }
}

/**
 * Error thrown when a resource already exists (HTTP 409 Conflict).
 * @extends AppError
 */
export class AlreadyExistsError extends AppError {
  /**
   * @param {string} [message="Element already exists"] - Custom error message.
   */
  constructor(message = "Element already exists") {
    super(message, 409);
  }
}

/**
 * Error thrown when request data fails validation (HTTP 400 Bad Request).
 * @extends AppError
 */
export class ValidationError extends AppError {
  /**
   * @param {string} [message="Invalid input data"] - Custom error message.
   * @param {Array<Object>} [details=[]] - Detailed validation issues.
   */
  constructor(message = "Invalid input data", details = []) {
    super(message, 400);
    this.details = details;
  }
}

/**
 * Error thrown when an external API or service fails (HTTP 502 Bad Gateway).
 * @extends AppError
 */
export class ExternalServiceError extends AppError {
  /**
   * @param {string} [message="External service error"] - Custom error message.
   */
  constructor(message = "External service error") {
    super(message, 502);
  }
}


/**
 * Generic Error
 * @extends AppError
 */
export class GenericError extends AppError {
  /**
   * @param {string} [message="GenericError service error"] - Custom error message.
   */
  constructor(message = "External service error") {
    super(message, 500);
  }
}