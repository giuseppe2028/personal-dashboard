import { Sequelize } from 'sequelize';
import { syncDatabase } from './syncDatabase.js';


const sequelize = new Sequelize({
  dialect: 'sqlite',
  storage: './database.db'
});

export const connectToDatabase = async () => {
    try {
        await sequelize.authenticate();
        console.log('Connection has been established successfully.');
        syncDatabase(sequelize); // Call the syncDatabase function to synchronize the database
        
    }
    catch (error) {
        console.error('Unable to connect to the database:', error);
    }
};

export { sequelize };