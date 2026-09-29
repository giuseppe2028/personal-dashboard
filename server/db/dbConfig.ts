/**
 * @fileoverview SQLite database connection and initialization configuration using Sequelize.
 * @module db/dbConfig
 */

import { Sequelize } from "sequelize";
import { syncDatabase } from "./syncDatabase.ts";
import { logger } from "../util/Logger.ts";

/**
 * Sequelize database instance configured for SQLite.
 */
const sequelize = new Sequelize({
  dialect: "sqlite",
  storage: process.env.DB_STORAGE || "./database.db",
  logging: (msg: string) => logger.debug(msg),
});

/**
 * Connects to the database and runs model synchronization.
 */
export const connectToDatabase = async (): Promise<void> => {
  try {
    await sequelize.authenticate();
    logger.info("Database connection has been established successfully.");
    await syncDatabase(sequelize);
  } catch (error) {
    const err = error as Error;
    logger.error("Unable to connect to the database:", { error: err.message, stack: err.stack });
    throw error;
  }
};

export { sequelize };