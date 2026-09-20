import { DataTypes} from 'sequelize';
import {sequelize} from '../db/dbConfig.js';

const Ingredient = sequelize.define('Ingredient', {
    id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true
    },
  name: {
    type: DataTypes.STRING,
    allowNull: false
  },
  kcal: {
    type: DataTypes.FLOAT,
    allowNull: false
  },
  protein: {
    type: DataTypes.FLOAT,
    allowNull: false
  },
  fat: {
    type: DataTypes.FLOAT,
    allowNull: false
  },
  carbs: {
    type: DataTypes.FLOAT,
    allowNull: false
  }
}, {
  timestamps: false
});



export default Ingredient;
