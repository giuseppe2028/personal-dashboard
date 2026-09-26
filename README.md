=== SHOPPING ===
- POST: carica ingrediente
- POST: carica ricetta
- GET: lista spesa
- GET: All ingredients
- GET: tutte le ricette

=== REVENUE ===
- POST: Carica spesa
- Ottieni spese (con filtri)
- genera excel

---

La lista della spesa è seprata dalla lista dei pasti.
Quindi ci sarà una tabella ingredienti, e una tabella lista della spesa. 
Ogni ingrediente però può essere messo nella lista della spesa.


Allora lista della spesa non è una tabella, ma una specie di view. 
Ogni ingrediente ha un attributo che dice se quell'ingrediente deve essere inserito o no all'interno della lista della spesa. L'attributo si chiama default-shopping-list. 
L'altro attributo sarà shopping_list; il quale indica se quell'elementi può essere inserito o no all'interno della lista della spesa. 

INGREDIENTE:

Ogni ingrediente ha: 
- codice
- Nome 
- Kcal/100g
- grassi 
- proteine 
- carbo 
- audit


INGREDIENTE-PASTO
- codice-ingrediente
- codice-pasto
- peso 

PASTO: 
- codice
- Nome 
- Kcal/100g
- grassi 
- proteine 
- carbo
- Preparazione
- Tempo di cottura 
- audit

shopping-list: 
- ingrediente (Chiave primaria) 
- quantità


---

Al posto di avere un chronejob, ristro l'entrata della lista della spesa, ed elimino quelli della settimana
---

Pasto: 
nome
descrizione
lista ingredienti


---- 


DEFECT: 

Quando elimini chiede un messaggio di conferma

---

Feat: 
 
Tutti quelli che segno dopo completati, la settiamana dopo devo comunque vederli non completati, e quelli aggiugni dalle ricette spariti. Mettere un pulsante per renderli default (e chiamata put al be).

---
Considera che bisogna mettere uno user context, con tutte le info dell'utente, quali: 
- Quante volte ti alleni
- Quanto sei alto
- Quanto pesi

Le quantità le stabilisce 