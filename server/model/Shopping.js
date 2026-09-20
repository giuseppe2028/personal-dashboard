import { DataTypes} from 'sequelize';
import {sequelize} from '../db/dbConfig.js';


const Shopping = sequelize.define('Shopping', {
    id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true
    },
  name: {
    type: DataTypes.STRING,
    allowNull: false
  },
  quantity: {
    type: DataTypes.FLOAT,
    allowNull: true
  },
  unit: {
    type: DataTypes.STRING,
    allowNull: false
  }
}, {
  timestamps: false
});



export default Shopping; 