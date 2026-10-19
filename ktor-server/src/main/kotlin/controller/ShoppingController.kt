package controller

import dto.CreateShoppingDto
import dto.ShoppingIngredientInput
import io.ktor.http.HttpStatusCode
import io.ktor.server.request.receive
import io.ktor.server.response.respond
import io.ktor.server.routing.Route
import io.ktor.server.routing.delete
import io.ktor.server.routing.get
import io.ktor.server.routing.patch
import io.ktor.server.routing.post
import io.ktor.server.routing.put
import io.ktor.server.routing.route
import service.ShoppingService

fun Route.shoppingRoutes(shoppingService: ShoppingService) {
    route("/shopping") {

        // GET /shopping  – all shopping lists
        get {
            val lists = shoppingService.getAllShoppingLists()
            call.respond(lists)
        }

        // GET /shopping/{id}  – single shopping list with items
        get("/{id}") {
            val id = call.parameters["id"]?.toIntOrNull()
                ?: return@get call.respond(HttpStatusCode.BadRequest, "Invalid id")
            val shopping = shoppingService.getShoppingById(id)
            call.respond(shopping)
        }

        // POST /shopping  – create a new shopping list (optionally with items)
        post {
            val dto = call.receive<CreateShoppingDto>()
            val created = shoppingService.createShopping(dto)
            call.respond(HttpStatusCode.Created, created)
        }

        // PUT /shopping/{id}  – rename a shopping list
        put("/{id}") {
            val id = call.parameters["id"]?.toIntOrNull()
                ?: return@put call.respond(HttpStatusCode.BadRequest, "Invalid id")
            val body = call.receive<Map<String, String>>()
            val name = body["name"] ?: return@put call.respond(HttpStatusCode.BadRequest, "Missing name")
            val updated = shoppingService.updateShopping(id, name)
            call.respond(updated)
        }

        // DELETE /shopping/{id}  – delete a shopping list (cascades items)
        delete("/{id}") {
            val id = call.parameters["id"]?.toIntOrNull()
                ?: return@delete call.respond(HttpStatusCode.BadRequest, "Invalid id")
            shoppingService.deleteShopping(id)
            call.respond(HttpStatusCode.NoContent)
        }

        // ── Ingredient management ──────────────────────────────────────────

        // POST /shopping/{id}/ingredients  – add an ingredient to the list
        post("/{id}/ingredients") {
            val shoppingId = call.parameters["id"]?.toIntOrNull()
                ?: return@post call.respond(HttpStatusCode.BadRequest, "Invalid id")
            val input = call.receive<ShoppingIngredientInput>()
            val updated = shoppingService.addIngredient(shoppingId, input)
            call.respond(HttpStatusCode.Created, updated)
        }

        // PUT /shopping/{id}/ingredients/{ingredientId}  – update quantity/unit/flags
        put("/{id}/ingredients/{ingredientId}") {
            val shoppingId = call.parameters["id"]?.toIntOrNull()
                ?: return@put call.respond(HttpStatusCode.BadRequest, "Invalid shopping id")
            val ingredientId = call.parameters["ingredientId"]?.toIntOrNull()
                ?: return@put call.respond(HttpStatusCode.BadRequest, "Invalid ingredient id")
            val input = call.receive<ShoppingIngredientInput>()
            val updated = shoppingService.updateIngredient(shoppingId, ingredientId, input)
            call.respond(updated)
        }

        // PATCH /shopping/{id}/ingredients/{ingredientId}/check  – toggle checked flag
        patch("/{id}/ingredients/{ingredientId}/check") {
            val shoppingId = call.parameters["id"]?.toIntOrNull()
                ?: return@patch call.respond(HttpStatusCode.BadRequest, "Invalid shopping id")
            val ingredientId = call.parameters["ingredientId"]?.toIntOrNull()
                ?: return@patch call.respond(HttpStatusCode.BadRequest, "Invalid ingredient id")
            val body = call.receive<Map<String, Boolean>>()
            val checked = body["checked"] ?: return@patch call.respond(HttpStatusCode.BadRequest, "Missing checked")
            val updated = shoppingService.checkIngredient(shoppingId, ingredientId, checked)
            call.respond(updated)
        }

        // DELETE /shopping/{id}/ingredients/{ingredientId}  – remove an ingredient
        delete("/{id}/ingredients/{ingredientId}") {
            val shoppingId = call.parameters["id"]?.toIntOrNull()
                ?: return@delete call.respond(HttpStatusCode.BadRequest, "Invalid shopping id")
            val ingredientId = call.parameters["ingredientId"]?.toIntOrNull()
                ?: return@delete call.respond(HttpStatusCode.BadRequest, "Invalid ingredient id")
            shoppingService.removeIngredient(shoppingId, ingredientId)
            call.respond(HttpStatusCode.NoContent)
        }
    }
}
