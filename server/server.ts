/**
 * @fileoverview Main Express server entry point.
 * @module server
 */

import "dotenv/config";
import express, { type Request, type Response, type NextFunction } from "express";
import cors from "cors";
// NOTE: import con estensione ".ts", perché il progetto viene eseguito con
// il "type stripping" nativo di Node (node server.ts), che risolve i moduli
// letteralmente e richiede l'estensione reale del file sorgente. Se in
// futuro si passasse a una compilazione tramite tsc verso una cartella
// dist/, questi andrebbero cambiati in ".js" (l'estensione del file
// compilato).
import shoppingRouter from "./routes/ShoppingListRoutes.ts";
import mealRouter from "./routes/MealRoutes.ts";
import ingredientRouter from "./routes/IngredientRoutes.ts";
import revenueRouter from "./routes/RevenueRoutes.ts";
import { connectToDatabase } from "./db/dbConfig.ts";
import "./model/associations.ts";
import { globalErrorHandler } from "./errors/ErrorHandler.ts";
import { logger } from "./util/Logger.ts";

const app = express();
const port = process.env.PORT || 3000;

// Initialize database connection and associations
try {
  await connectToDatabase();
} catch (error) {
  const err = error as Error;
  logger.error("Database initialization failed on startup:", { error: err.message });
}

// Global Middlewares
app.use(cors());
app.use(express.json());

// Request logging middleware
app.use((req: Request, _res: Response, next: NextFunction) => {
  logger.info(`Incoming Request: ${req.method} ${req.originalUrl}`);
  next();
});

// Health check / Root route
app.get("/", (_req: Request, res: Response) => {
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
const gracefulShutdown = (signal: NodeJS.Signals): void => {
  logger.info(`Received ${signal}. Shutting down gracefully...`);
  server.close(() => {
    logger.info("HTTP server closed.");
    process.exit(0);
  });
};

process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));
process.on("SIGINT", () => gracefulShutdown("SIGINT"));

export default app;