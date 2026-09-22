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
class Meal extends Model {}

Meal.init(
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    name: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true,
      validate: {
        notEmpty: true,
      },
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    kcal: {
      type: DataTypes.FLOAT,
      allowNull: false,
      defaultValue: 0,
      validate: {
        min: 0,
      },
    },
    protein: {
      type: DataTypes.FLOAT,
      allowNull: false,
      defaultValue: 0,
      validate: {
        min: 0,
      },
    },
    fat: {
      type: DataTypes.FLOAT,
      allowNull: false,
      defaultValue: 0,
      validate: {
        min: 0,
      },
    },
    carbs: {
      type: DataTypes.FLOAT,
      allowNull: false,
      defaultValue: 0,
      validate: {
        min: 0,
      },
    },
    preparation: {
      type: DataTypes.TEXT,
      allowNull: false,
      defaultValue: "",
    },
    cookingTime: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
      validate: {
        min: 0,
      },
    },
  },
  {
    sequelize,
    modelName: "Meal",
    tableName: "Meals",
    timestamps: false,
  }
);

export default Meal;