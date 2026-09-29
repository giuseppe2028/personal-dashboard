# Da aggiungere al backend

**Modello Shopping**: aggiungi `checked: { type: BOOLEAN, allowNull: false, defaultValue: false }`
(nel tuo modello `isDefault` usa `default: true` invece di `defaultValue: true`: va corretto).

**Rotte** (ShoppingRoutes.js), stesso stile delle altre:
- GET    /shopping/cart          -> lista completa
- POST   /shopping/cart          -> body: name, quantity?, unit ("g"|"pz"), isDefault?
- PUT    /shopping/cart/:id      -> body parziale: name, quantity, unit, isDefault, checked
- DELETE /shopping/cart/:id

Validazione consigliata: `body("unit").optional().isIn(["g","pz"])`, `body("checked").optional().isBoolean()`.

**Meals**: GET /meals e /meals/:id devono includere gli ingredienti, con quantity e unit
nella tabella MealIngredient (il frontend legge `ingredients[]` oppure `Ingredients[].MealIngredient`).

**CORS**: consenti solo l'origine del frontend (es. http://localhost:5173) e aggiungi helmet + express-rate-limit.
