/**
 * @fileoverview SQLite database connection and initialization configuration using Sequelize.
 * @module db/dbConfig
 */

import { Sequelize } from "sequelize";
import { syncDatabase } from "./syncDatabase.js";
import { logger } from "../util/Logger.js";

/**
 * Sequelize database instance configured for SQLite.
 * @type {Sequelize}
 */
const sequelize = new Sequelize({
  dialect: "sqlite",
  storage: process.env.DB_STORAGE || "./database.db",
  logging: (msg) => logger.debug(msg),
});

/**
 * Connects to the database and runs model synchronization.
 *
 * @returns {Promise<void>}
 */
export const connectToDatabase = async () => {
  try {
    await sequelize.authenticate();
    logger.info("Database connection has been established successfully.");
    await syncDatabase(sequelize);
  } catch (error) {
    logger.error("Unable to connect to the database:", { error: error.message, stack: error.stack });
    throw error;
  }
};

export { sequelize };