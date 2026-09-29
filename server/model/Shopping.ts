/**
 * @fileoverview Shopping Sequelize Model definition.
 * @module model/Shopping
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
 * Shopping Model Class representing items in the shopping list.
 */
class Shopping extends Model<
  InferAttributes<Shopping>,
  InferCreationAttributes<Shopping>
> {
  declare id: CreationOptional<number>;
  declare name: string;
}

Shopping.init(
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    name: {
      type: DataTypes.STRING,
      allowNull: false,
      validate: {
        notEmpty: true,
      },
    },
  },
  {
    sequelize,
    modelName: "Shopping",
    tableName: "Shoppings",
    timestamps: true,
  }
);

export default Shopping;