/**
 * @fileoverview Ingredient Sequelize Model definition.
 * @module model/Ingredient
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
 * Ingredient Model Class representing individual food ingredients.
 */
class Ingredient extends Model<
  InferAttributes<Ingredient>,
  InferCreationAttributes<Ingredient>
> {
  declare id: CreationOptional<number>;
  declare name: string;
  declare kcal: CreationOptional<number>;
  declare protein: CreationOptional<number>;
  declare fat: CreationOptional<number>;
  declare carbs: CreationOptional<number>;
  declare default: CreationOptional<boolean>;

  // Nota: createdAt/updatedAt non vengono dichiarati qui perché, se dichiarati,
  // TypeScript pretende una entry esplicita per loro anche nell'oggetto passato
  // a .init(), mentre Sequelize li gestisce già in automatico con timestamps: true.
}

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
    default: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    },
  },
  {
    sequelize,
    modelName: "Ingredient",
    tableName: "Ingredients",
    timestamps: true,
  }
);

export default Ingredient;