/**
 * @fileoverview One-off / migration-style script that (attempts to) create a
 * materialized view of monthly category totals.
 *
 * FIXME: questo file, così come nell'originale JS, presenta diversi problemi
 * che NON sono stati corretti nella logica (solo resi compilabili in TS):
 *  1. Import senza estensione -> corretto qui in ".ts", richiesta dai moduli
 *     ESM di Node quando eseguiti con il "type stripping" nativo (node
 *     file.ts), altrimenti la risoluzione del modulo fallisce.
 *  2. "await" a livello di modulo -> incapsulato in una IIFE async, perché
 *     il top-level await richiede "module": "esnext"/"es2022+" e
 *     target ES2022 nel tsconfig, non garantito in questo progetto.
 *  3. La query usa sintassi PostgreSQL (DATE_TRUNC, CREATE MATERIALIZED VIEW)
 *     che SQLite (il dialect configurato in dbConfig.ts) NON supporta.
 *  4. La query referenzia colonne "date" e "categoria" che non esistono nel
 *     modello Expense (che ha invece "anno", "mese", "categoriaOriginale").
 * Questo script, ad oggi, fallirebbe a runtime contro il database SQLite
 * configurato nel progetto. Va rivisto prima di essere eseguito.
 */

import { sequelize } from "./dbConfig.ts";

const run = async (): Promise<void> => {
  const queryInterface = sequelize.getQueryInterface();

  await queryInterface.sequelize.query(`
    CREATE MATERIALIZED VIEW monthly_category_totals AS
    SELECT
      DATE_TRUNC('month', date) AS month,
      categoria,
      SUM(CASE WHEN importo < 0 THEN ABS(importo) ELSE 0 END) AS expenses,
      SUM(CASE WHEN importo > 0 THEN importo ELSE 0 END) AS income
    FROM Expense
    GROUP BY categoria, mese;
  `);
};

run();