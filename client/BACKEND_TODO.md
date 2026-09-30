# Contratto API usato dal frontend (verifica che coincida)
- GET /shopping/list -> [{id,name,createdAt, Ingredients?}]   (se include Ingredients mostro il conteggio)
- POST /shopping/list  body {name} -> {id,...}
- GET /shopping/list/:id -> {id,name,createdAt,Ingredients:[{id,name,Shopping_Ingredient:{quantity,unityOfMeasure,default,checked}}]}
- POST /shopping/list/:id/ingredients  body {ingredientId,quantity,unityOfMeasure,default}
- PUT  /shopping/list/:id/ingredients/:ingredientId  body parziale {quantity,unityOfMeasure,default,checked}
- DELETE idem. Unità: "g" | "pz". Quantità: intero (il campo è INTEGER).

# Problemi trovati nel backend
1. associations.ts: Meal_Ingredient è definito con nome 'Shopping_Ingredient' (copia-incolla): il secondo define sovrascrive il primo. Va chiamato 'Meal_Ingredient'.
2. ShoppingRoutes: deleteListIngredientFromList e modifyListIngredientFromList non sono importate.
3. DELETE .../ingredients/:ingredientId non valida ingredientId.
4. POST /list e POST /list/:id/ingredients senza validazione (quantity intera >=1, unityOfMeasure in g|pz) e rispondono 200 invece di 201.
5. La tabella di collegamento ha chiave (shoppingId, ingredientId): un ingrediente compare una sola volta per lista, quindi non si possono avere due righe con unità diverse.
6. POST /ingredients con nome già esistente fallisce (nome univoco): il frontend lo evita riusando l'ingrediente.
