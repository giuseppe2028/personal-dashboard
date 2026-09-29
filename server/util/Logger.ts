/**
 * @fileoverview Winston logger configuration for structured logging across the application.
 * @module util/Logger
 */

import winston from "winston";

const { combine, timestamp, json, printf, colorize } = winston.format;

/**
 * Custom console log formatting for development readability.
 */
const consoleFormat = printf((info: winston.Logform.TransformableInfo) => {
  // "timestamp" viene aggiunto dinamicamente da combine(timestamp(), ...)
  // e non fa parte del tipo base TransformableInfo: estratto qui via cast,
  // come nell'originale JS dove non era comunque tipizzato.
  const { level, message, timestamp: ts, ...metadata } = info as winston.Logform.TransformableInfo & {
    timestamp?: string;
  };

  let metaStr = "";
  if (Object.keys(metadata).length > 0) {
    metaStr = ` ${JSON.stringify(metadata)}`;
  }
  return `[${ts}] [${level}]: ${message}${metaStr}`;
});

/**
 * Winston application logger instance.
 */
export const logger: winston.Logger = winston.createLogger({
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