package controller

import dto.IngredientDto
import dto.UpdateIngredientDto
import io.ktor.http.HttpStatusCode
import io.ktor.server.request.receive
import io.ktor.server.response.respond
import io.ktor.server.routing.Route
import io.ktor.server.routing.delete
import io.ktor.server.routing.get
import io.ktor.server.routing.post
import io.ktor.server.routing.put
import io.ktor.server.routing.route
import service.IngredientService

fun Route.ingredientRoutes(ingredientService: IngredientService) {
    route("/ingredients") {
        get {
            val ingredients = ingredientService.getAllIngredients()
            call.respond(ingredients)
        }

        get("/{id}") {
            val id = call.parameters["id"]?.toIntOrNull()
                ?: return@get call.respond(HttpStatusCode.BadRequest, mapOf("error" to "Invalid id"))
            val ingredient = ingredientService.getIngredientById(id)
            call.respond(ingredient)
        }

        post {
            val ingredient = call.receive<IngredientDto>()
            val created = ingredientService.createIngredient(ingredient)
            call.respond(HttpStatusCode.Created, created)
        }

        put("/{id}") {
            val id = call.parameters["id"]?.toIntOrNull()
                ?: return@put call.respond(HttpStatusCode.BadRequest, mapOf("error" to "Invalid id"))
            val patch = call.receive<UpdateIngredientDto>()
            val ingredient = ingredientService.updateIngredientPartial(id, patch)
            call.respond(ingredient)
        }

        delete("/{id}") {
            val id = call.parameters["id"]?.toIntOrNull()
                ?: return@delete call.respond(HttpStatusCode.BadRequest, mapOf("error" to "Invalid id"))
            val deleted = ingredientService.deleteIngredient(id)
            call.respond(deleted)
        }
    }
}
