/**
 * @fileoverview Main Express server entry point.
 * @module server
 */

import "dotenv/config";
import express from "express";
import cors from "cors";
import shoppingRouter from "./routes/ShoppingListRoutes.js";
import mealRouter from "./routes/MealRoutes.js";
import ingredientRouter from "./routes/IngredientRoutes.js";
import revenueRouter from "./routes/RevenueRoutes.js";
import { connectToDatabase } from "./db/dbConfig.js";
import "./model/associations.js";
import { globalErrorHandler } from "./errors/ErrorHandler.js";
import { logger } from "./util/Logger.js";

const app = express();
const port = process.env.PORT || 3000;

// Initialize database connection and associations
try {
  await connectToDatabase();
} catch (error) {
  logger.error("Database initialization failed on startup:", { error: error.message });
}

// Global Middlewares
app.use(cors());
app.use(express.json());

// Request logging middleware
app.use((req, _res, next) => {
  logger.info(`Incoming Request: ${req.method} ${req.originalUrl}`);
  next();
});

// Health check / Root route
app.get("/", (_req, res) => {
  res.json({
    status: "online",
    message: "Personal Assistant Backend API is running",
    timestamp: new Date().toISOString(),
  });
});

// Route registration
app.use("/shopping", shoppingRouter);
app.use("/meals", mealRouter);
app.use("/ingredients", ingredientRouter);
app.use("/revenue", revenueRouter);

// Global Error Handler Middleware
app.use(globalErrorHandler);

// Start HTTP Server
const server = app.listen(port, () => {
  logger.info(`Personal Assistant Server listening on port ${port}`);
});

// Graceful shutdown handling
const gracefulShutdown = (signal) => {
  logger.info(`Received ${signal}. Shutting down gracefully...`);
  server.close(() => {
    logger.info("HTTP server closed.");
    process.exit(0);
  });
};

process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));
process.on("SIGINT", () => gracefulShutdown("SIGINT"));

export default app;
