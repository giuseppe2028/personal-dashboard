/**
 * @fileoverview Meal Sequelize Model definition.
 * @module model/Meal
 */

import { DataTypes, Model } from "sequelize";
import { sequelize } from "../db/dbConfig.js";

/**
 * @typedef {Object} MealAttributes
 * @property {number} [id] - Primary key, auto-incremented.
 * @property {string} name - Name of the meal / recipe.
 * @property {string} [description] - Full description of the meal.
 * @property {number} kcal - Total estimated calories.
 * @property {number} protein - Total protein content in grams.
 * @property {number} fat - Total fat content in grams.
 * @property {number} carbs - Total carbohydrates content in grams.
 * @property {string} preparation - Preparation instructions and steps.
 * @property {number} cookingTime - Cooking time in minutes.
 */

/**
 * Meal Model Class representing recipes and prepared meals.
 * @extends {Model<MealAttributes>}
 */
class Exspense extends Model {}

Exspense.init(
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    conto: {
      type: DataTypes.STRING,
      allowNull: false,
      validate: {
        notEmpty: true,
      },
    },
    esercente: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    importo: {
      type: DataTypes.FLOAT,
      allowNull: false,
      validate: {
        min: 0,
      },
    },
    categoriaOriginale: {
      type: DataTypes.STRING,
      allowNull: false
    },
    note:{
        type: DataTypes.TEXT,
        allowNull: false,
    },
    anno:{
        type: DataTypes.INTEGER
    },
    mese:{
        type: DataTypes.INTEGER
    }
  },
  {
    sequelize,
    modelName: "Expense",
    tableName: "Expense",
    timestamps: true,
  }
);

export default Exspense;