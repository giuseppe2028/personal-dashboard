/**
 * @fileoverview Winston logger configuration for structured logging across the application.
 * @module util/Logger
 */

import winston from "winston";

const { combine, timestamp, json, printf, colorize } = winston.format;

/**
 * Custom console log formatting for development readability.
 */
const consoleFormat = printf(({ level, message, timestamp, ...metadata }) => {
  let metaStr = "";
  if (Object.keys(metadata).length > 0) {
    metaStr = ` ${JSON.stringify(metadata)}`;
  }
  return `[${timestamp}] [${level}]: ${message}${metaStr}`;
});

/**
 * Winston application logger instance.
 * @type {winston.Logger}
 */
export const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || "info",
  format: combine(
    timestamp({ format: "YYYY-MM-DD HH:mm:ss" }),
    json()
  ),
  transports: [
    new winston.transports.File({ filename: "error.log", level: "error" }),
    new winston.transports.File({ filename: "combined.log" }),
  ],
});

// If not in production, log with clean colorized format to the console
if (process.env.NODE_ENV !== "production") {
  logger.add(
    new winston.transports.Console({
      format: combine(
        colorize(),
        timestamp({ format: "YYYY-MM-DD HH:mm:ss" }),
        consoleFormat
      ),
    })
  );
}