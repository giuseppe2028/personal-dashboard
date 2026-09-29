/**
 * @fileoverview Conto Sequelize Model definition.
 * @module model/Conto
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
 * Conto Model Class representing a financial account ("conto") to which
 * expenses can be associated.
 */
class Conto extends Model<InferAttributes<Conto>, InferCreationAttributes<Conto>> {
  declare id: CreationOptional<number>;
  declare name: string;
}

Conto.init(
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
    modelName: "Conto",
    tableName: "Conto",
    timestamps: true,
  }
);

export default Conto;