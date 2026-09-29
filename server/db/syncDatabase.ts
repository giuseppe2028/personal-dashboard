/**
 * @fileoverview Database schema synchronization utility.
 * @module db/syncDatabase
 */

import { logger } from "../util/Logger.ts";

/**
 * Synchronizes the Sequelize models with the SQLite database schema.
 *
 * @param {import("sequelize").Sequelize} sequelizeInstance - Active Sequelize instance.
 * @returns {Promise<void>}
 */
export const syncDatabase = async (sequelizeInstance) => {
  try {
    await sequelizeInstance.sync({ alter: true });
    logger.info("Database synchronized successfully.");
  } catch (error) {
    logger.error("Error synchronizing database schema:", { error: error.message, stack: error.stack });
    throw error;
  }
};