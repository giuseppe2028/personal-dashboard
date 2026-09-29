/**
 * @fileoverview CategoriaSpesa Sequelize Model definition.
 * @module model/CategoriaSpesa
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
 * CategoriaSpesa Model Class representing an expense category, to which
 * expenses can be associated.
 */
class CategoriaSpesa extends Model<
  InferAttributes<CategoriaSpesa>,
  InferCreationAttributes<CategoriaSpesa>
> {
  declare id: CreationOptional<number>;
  declare name: string;
}

CategoriaSpesa.init(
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
    modelName: "CategoriaSpesa",
    tableName: "CategoriaSpesa",
    timestamps: true,
  }
);

export default CategoriaSpesa;