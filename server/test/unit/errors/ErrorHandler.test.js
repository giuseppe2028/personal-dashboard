/**
 * @fileoverview Unit tests for ErrorHandler middleware functions.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { validatorRequestError, globalErrorHandler } from "@server/errors/ErrorHandler.js";
import { AppError, ValidationError } from "@server/errors/ServerError.js";

// Mock express-validator
vi.mock("express-validator", () => ({
  validationResult: vi.fn(),
}));

// Mock logger to silence output during tests
vi.mock("@server/util/Logger.js", () => ({
  logger: {
    error: vi.fn(),
    info: vi.fn(),
    debug: vi.fn(),
    warn: vi.fn(),
  },
}));

import { validationResult } from "express-validator";

describe("validatorRequestError", () => {
  let req, res, next;

  beforeEach(() => {
    req = { method: "POST", originalUrl: "/test" };
    res = {
      status: vi.fn().mockReturnThis(),
      json: vi.fn().mockReturnThis(),
    };
    next = vi.fn();
  });

  it("should call next() when there are no validation errors", () => {
    validationResult.mockReturnValue({ isEmpty: () => true });
    validatorRequestError(req, res, next);
    expect(next).toHaveBeenCalledOnce();
    expect(res.status).not.toHaveBeenCalled();
  });

  it("should return 400 with errors when validation fails", () => {
    const mockErrors = [{ msg: "Name is required", param: "name" }];
    validationResult.mockReturnValue({
      isEmpty: () => false,
      array: () => mockErrors,
    });

    validatorRequestError(req, res, next);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({
      success: false,
      message: "Validation failed",
      errors: mockErrors,
    });
    expect(next).not.toHaveBeenCalled();
  });
});

describe("globalErrorHandler", () => {
  let req, res, next;

  beforeEach(() => {
    req = { method: "GET", originalUrl: "/test" };
    res = {
      status: vi.fn().mockReturnThis(),
      json: vi.fn().mockReturnThis(),
    };
    next = vi.fn();
    // Ensure NODE_ENV is not 'development' for consistent output
    delete process.env.NODE_ENV;
  });

  it("should handle AppError with correct statusCode", () => {
    const err = new AppError("Not found", 404);
    globalErrorHandler(err, req, res, next);

    expect(res.status).toHaveBeenCalledWith(404);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: false,
        message: "Not found",
      })
    );
  });

  it("should handle ValidationError with details in response", () => {
    const details = [{ field: "name", msg: "required" }];
    const err = new ValidationError("Bad request", details);
    globalErrorHandler(err, req, res, next);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: false,
        message: "Bad request",
        errors: details,
      })
    );
  });

  it("should handle generic Error with 500 statusCode", () => {
    const err = new Error("Unexpected crash");
    globalErrorHandler(err, req, res, next);

    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: false,
        message: "Unexpected crash",
      })
    );
  });

  it("should include stack trace in development mode", () => {
    process.env.NODE_ENV = "development";
    const err = new AppError("Dev error", 500);
    globalErrorHandler(err, req, res, next);

    const callArg = res.json.mock.calls[0][0];
    expect(callArg.stack).toBeDefined();
    delete process.env.NODE_ENV;
  });

  it("should not include stack trace in non-development mode", () => {
    process.env.NODE_ENV = "production";
    const err = new AppError("Prod error", 500);
    globalErrorHandler(err, req, res, next);

    const callArg = res.json.mock.calls[0][0];
    expect(callArg.stack).toBeUndefined();
    delete process.env.NODE_ENV;
  });

  it("should not include errors key when err.details is falsy", () => {
    const err = new AppError("Simple error", 400);
    // AppError has no .details property — branch: err.details ? { errors: err.details } : {}
    globalErrorHandler(err, req, res, next);

    const callArg = res.json.mock.calls[0][0];
    expect(callArg.errors).toBeUndefined();
  });

  it("should use fallback message when err.message is falsy", () => {
    const err = new Error();
    err.message = "";  // falsy message → triggers || "Internal server error" branch
    globalErrorHandler(err, req, res, next);

    const callArg = res.json.mock.calls[0][0];
    expect(callArg.message).toBe("Internal server error");
  });
});
