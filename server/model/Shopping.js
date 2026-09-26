/**
 * @fileoverview Shopping Sequelize Model definition.
 * @module model/Shopping
 */

import { DataTypes, Model } from "sequelize";
import { sequelize } from "../db/dbConfig.js";

/**
 * @typedef {Object} ShoppingAttributes
 * @property {number} [id] - Primary key, auto-incremented.
 * @property {string} name - Name of the item to purchase.
 * @property {number} [quantity] - Quantity of the item.
 * @property {string} unit - Unit of measure (e.g. g, kg, ml, l, pcs).
 */

/**
 * Shopping Model Class representing items in the shopping list.
 * @extends {Model<ShoppingAttributes>}
 */
class Shopping extends Model {}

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
    isDefault:{
      type: DataTypes.BOOLEAN,
      allowNull: false,
      default: true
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