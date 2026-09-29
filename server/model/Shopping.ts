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
  declare quantity: number | null;
  declare unit: CreationOptional<string>;
  declare isDefault: boolean;

  // Nota: createdAt/updatedAt non vengono dichiarati qui perché, se dichiarati,
  // TypeScript pretende una entry esplicita per loro anche nell'oggetto passato
  // a .init(), mentre Sequelize li gestisce già in automatico con timestamps: true.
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
    quantity: {
      type: DataTypes.FLOAT,
      allowNull: true,
      validate: {
        min: 0,
      },
    },
    unit: {
      type: DataTypes.STRING,
      allowNull: false,
      defaultValue: "pcs",
    },
    isDefault: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      // NOTE: nell'originale è "default: true" invece di "defaultValue: true"
      // (probabile refuso), quindi Sequelize non applica alcun default reale.
      // Mantenuto identico per non alterare il comportamento esistente.
      default: true,
    } as any,
  },
  {
    sequelize,
    modelName: "Shopping",
    tableName: "Shoppings",
    timestamps: true,
  }
);

export default Shopping;