import { where } from "sequelize";
import { logger } from "../util/Logger";
import Exspense from "../model/Exspense";

export const getExpenses = async(filters = {})=>{
    try {
        
        const exspenses = await Exspense.findAll({where:filters})
        logger.info("get expenses:",{exspenses})
        return exspenses;
    } catch (error) {
        logger.error("Error updating ingredient:", { error: error.message, ingredientId });
        throw error;
    }
}

export const getTotal = async(filters = {})=>{
    
}

export const generateExcelWithReport = async(filters = {})=>{
    
}

export const insertExpense = (body)=>{

}

