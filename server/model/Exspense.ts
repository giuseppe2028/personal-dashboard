/**
 * @fileoverview Expense Sequelize Model definition.
 * @module model/Expense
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
 * Expense Model Class representing a financial expense entry.
 */
class Exspense extends Model<
  InferAttributes<Exspense>,
  InferCreationAttributes<Exspense>
> {
  declare id: CreationOptional<number>;
  declare conto: string;
  declare esercente: string;
  declare importo: number;
  declare categoriaOriginale: string;
  declare note: string;
  declare anno: number | null;
  declare mese: number | null;

  // Nota: createdAt/updatedAt non vengono dichiarati qui perché, se dichiarati,
  // TypeScript pretende una entry esplicita per loro anche nell'oggetto passato
  // a .init(), mentre Sequelize li gestisce già in automatico con timestamps: true.
}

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
      allowNull: false,
    },
    note: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
    anno: {
      type: DataTypes.INTEGER,
    },
    mese: {
      type: DataTypes.INTEGER,
    },
  },
  {
    sequelize,
    modelName: "Expense",
    tableName: "Expense",
    timestamps: true,
  }
);

export default Exspense;