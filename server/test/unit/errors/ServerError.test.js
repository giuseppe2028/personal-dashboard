/**
 * @fileoverview Unit tests for custom error classes in ServerError.js
 */
import { describe, it, expect } from "vitest";
import {
  AppError,
  NotFoundError,
  AlreadyExistsError,
  ValidationError,
  ExternalServiceError,
} from "@server/errors/ServerError.js";

describe("AppError", () => {
  it("should create an error with default statusCode 500 and isOperational true", () => {
    const err = new AppError("Something broke");
    expect(err.message).toBe("Something broke");
    expect(err.statusCode).toBe(500);
    expect(err.isOperational).toBe(true);
    expect(err.name).toBe("AppError");
    expect(err instanceof Error).toBe(true);
  });

  it("should accept custom statusCode and isOperational", () => {
    const err = new AppError("Custom", 418, false);
    expect(err.statusCode).toBe(418);
    expect(err.isOperational).toBe(false);
  });

  it("should have a stack trace", () => {
    const err = new AppError("test");
    expect(err.stack).toBeDefined();
  });
});

describe("NotFoundError", () => {
  it("should default to 404 and default message", () => {
    const err = new NotFoundError();
    expect(err.statusCode).toBe(404);
    expect(err.message).toBe("No elements found");
    expect(err instanceof AppError).toBe(true);
    expect(err.name).toBe("NotFoundError");
  });

  it("should accept a custom message", () => {
    const err = new NotFoundError("User not found");
    expect(err.message).toBe("User not found");
    expect(err.statusCode).toBe(404);
  });
});

describe("AlreadyExistsError", () => {
  it("should default to 409 and default message", () => {
    const err = new AlreadyExistsError();
    expect(err.statusCode).toBe(409);
    expect(err.message).toBe("Element already exists");
    expect(err instanceof AppError).toBe(true);
    expect(err.name).toBe("AlreadyExistsError");
  });

  it("should accept a custom message", () => {
    const err = new AlreadyExistsError("Email already taken");
    expect(err.message).toBe("Email already taken");
  });
});

describe("ValidationError", () => {
  it("should default to 400, default message, and empty details", () => {
    const err = new ValidationError();
    expect(err.statusCode).toBe(400);
    expect(err.message).toBe("Invalid input data");
    expect(err.details).toEqual([]);
    expect(err instanceof AppError).toBe(true);
    expect(err.name).toBe("ValidationError");
  });

  it("should accept a custom message and details", () => {
    const details = [{ field: "name", msg: "required" }];
    const err = new ValidationError("Bad input", details);
    expect(err.message).toBe("Bad input");
    expect(err.details).toEqual(details);
  });
});

describe("ExternalServiceError", () => {
  it("should default to 502 and default message", () => {
    const err = new ExternalServiceError();
    expect(err.statusCode).toBe(502);
    expect(err.message).toBe("External service error");
    expect(err instanceof AppError).toBe(true);
    expect(err.name).toBe("ExternalServiceError");
  });

  it("should accept a custom message", () => {
    const err = new ExternalServiceError("Gemini is down");
    expect(err.message).toBe("Gemini is down");
  });
});

