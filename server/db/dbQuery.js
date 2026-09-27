import { sequelize } from "./dbConfig";

const queryInterface = sequelize.getQueryInterface();

await queryInterface.sequelize.query(`
  CREATE MATERIALIZED VIEW monthly_category_totals AS
  SELECT
    DATE_TRUNC('month', date) AS month,
    categoria,
    SUM(CASE WHEN importo < 0 THEN ABS(importo) ELSE 0 END) AS expenses,
    SUM(CASE WHEN importo > 0 THEN importo ELSE 0 END) AS income
  FROM Expense
  GROUP BY categoria,mese;
`);