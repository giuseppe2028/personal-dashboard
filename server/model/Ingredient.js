/**
 * @fileoverview Ingredient Sequelize Model definition.
 * @module model/Ingredient
 */

import { DataTypes, Model } from "sequelize";
import { sequelize } from "../db/dbConfig.js";

/**
 * @typedef {Object} IngredientAttributes
 * @property {number} [id] - Primary key, auto-incremented.
 * @property {string} name - Name of the ingredient.
 * @property {number} kcal - Calories per unit/serving.
 * @property {number} protein - Protein content in grams.
 * @property {number} fat - Fat content in grams.
 * @property {number} carbs - Carbohydrates content in grams.
 */

/**
 * Ingredient Model Class representing individual food ingredients.
 * @extends {Model<IngredientAttributes>}
 */
class Ingredient extends Model {}

Ingredient.init(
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
    default:{
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    }
  },
  {
    sequelize,
    modelName: "Ingredient",
    tableName: "Ingredients",
    timestamps: true,
  }
);

export default Ingredient;
