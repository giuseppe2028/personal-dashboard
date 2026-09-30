  /**
   * @fileoverview Database Model Associations (Entity Relationships).
   * @module model/associations
   */

  import Shopping from "./Shopping.ts";
  import Ingredient from "./Ingredient.ts";
  import Meal from "./Meal.ts";
  import { logger } from "../util/Logger.ts";
  import Exspense from "./Exspense.ts";
  import Conto from "./Conto.ts";
  import CategoriaSpesa from "./CategoriaSpesa.ts";
  import { sequelize } from "../db/dbConfig.ts";
  import { DataTypes } from "sequelize";


  const Shopping_Ingredient = sequelize.define(
    'Shopping_Ingredient',
    {
      quantity: DataTypes.INTEGER,
      unityOfMeasure: DataTypes.STRING,
      default: DataTypes.BOOLEAN, 
      checked:DataTypes.BOOLEAN
    },
    { timestamps: true },
  );


  const Meal_Ingredient = sequelize.define(
    'Meal_Ingredient',
    {
      quantity: DataTypes.INTEGER,
      unityOfMeasure: DataTypes.STRING
    },
    { timestamps: true },
  );

  // Many-to-Many: Shopping <-> Ingredient
  Shopping.belongsToMany(Ingredient, {
    through: "Shopping_Ingredient",
    foreignKey: "shoppingId",
    otherKey: "ingredientId",
  });

  Ingredient.belongsToMany(Shopping, {
    through: "Shopping_Ingredient",
    foreignKey: "ingredientId",
    otherKey: "shoppingId",
  });


  // Many-to-Many: Meal <-> Ingredient
  Meal.belongsToMany(Ingredient, {
    through: "Meal_Ingredient",
    foreignKey: "mealId",
    otherKey: "ingredientId",
  });

  Ingredient.belongsToMany(Meal, {
    through: "Meal_Ingredient",
    foreignKey: "ingredientId",
    otherKey: "mealId",
  });

  // FIXME: il commento dichiara una relazione 1-a-molti ("1 conto è associato
  // a molte spese"), ma hasOne/belongsTo in Sequelize definiscono una
  // relazione 1-a-1 (la foreign key su Conto punta a UNA sola Exspense).
  // Per ottenere davvero "1 Conto -> molte Exspense" servirebbe invece:
  //   Conto.hasMany(Exspense);
  //   Exspense.belongsTo(Conto);
  // Non modificato per non alterare il comportamento esistente: da rivedere
  // con l'autore originale.
  //
  // 1 Expenses is associate to 1 Conto
  // 1 conto is associated to many exoenses
  Exspense.hasOne(Conto);
  Conto.belongsTo(Exspense);

  // FIXME: stesso problema della relazione precedente, applicato a
  // CategoriaSpesa: hasOne/belongsTo produce una relazione 1-a-1, non 1-a-molti
  // come indicato dal commento originale.
  //
  // 1 Expenses is associate to 1 CategoriaSpesa
  // 1 CategoriaSpesa is associated to many exoenses
  Exspense.hasOne(CategoriaSpesa);
  CategoriaSpesa.belongsTo(Exspense);

  logger.info("Database model associations successfully initialized.");

  export { Shopping, Ingredient, Meal };