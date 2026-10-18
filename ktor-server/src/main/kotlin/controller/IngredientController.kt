package controller

import com.sun.management.internal.GcInfoCompositeData.getId
import data.ShoppingIngredientTable.ingredient
import dto.IngredientDto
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
import service.IngredientServiceImpl

fun Route.ingredientRoutes(ingredientService: IngredientService) {
    route("/ingredients") {
        get {
            val ingredients = ingredientService.getAllIngredients()
            call.respond(ingredients)
        }

        get("/{id}"){
            val id: Int = (call.parameters["id"] ?: return@get call.respond(HttpStatusCode.BadRequest)).toInt()
            val ingredient = ingredientService.getIngredientById(id);
            call.respond(ingredient)
        }

        post {
            val ingredient = call.receive<IngredientDto>()
            val createIngredient = ingredientService.createIngredient(ingredient)
            call.respond(createIngredient)
        }

        put("/{id}"){
            val id: Int = (call.parameters["id"] ?: return@put call.respond(HttpStatusCode.BadRequest)).toInt()
            val ingredientDto = call.receive<IngredientDto>()
            val ingredient = ingredientService.updateIngredient(id,ingredientDto);
            call.respond(ingredient)
        }

        delete("/{id}"){
            val id: Int = (call.parameters["id"] ?: return@delete call.respond(HttpStatusCode.BadRequest)).toInt()
            val delete = ingredientService.deleteIngredient(id);
            call.respond(delete)
        }
    }
}