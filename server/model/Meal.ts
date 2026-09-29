/**
 * @fileoverview Meal Sequelize Model definition.
 * @module model/Meal
 */

import {
  DataTypes,
  Model,
  type CreationOptional,
  type InferAttributes,
  type InferCreationAttributes,
} from "sequelize";
import { sequelize } from "../db/dbConfig.ts";

/**
 * Meal Model Class representing recipes and prepared meals.
 */
class Meal extends Model<InferAttributes<Meal>, InferCreationAttributes<Meal>> {
  declare id: CreationOptional<number>;
  declare name: string;
  declare description: CreationOptional<string | null>;
  declare kcal: CreationOptional<number>;
  declare protein: CreationOptional<number>;
  declare fat: CreationOptional<number>;
  declare carbs: CreationOptional<number>;
  declare preparation: CreationOptional<string>;
  declare cookingTime: CreationOptional<number>;
}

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