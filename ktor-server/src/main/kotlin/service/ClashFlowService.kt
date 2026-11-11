package service

import enums.ContoEnum

interface CashFlowService {
    /**
     * Processa un CSV caricato, lo classifica tramite AI e salva le transazioni nel DB.
     *
     * @param csv    contenuto grezzo del file CSV
     * @param conto  conto bancario di provenienza (es. REVOLUT, UNICREDIT)
     */
    suspend fun processCsv(csv: ByteArray, conto: ContoEnum)
}