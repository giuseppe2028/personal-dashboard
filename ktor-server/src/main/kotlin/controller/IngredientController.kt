package controller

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
        get("/"){
            val ingredients = ingredientService.getAllIngredients()
            call.respond(ingredients)
        }

        get("/{id}"){

        }

        post("/"){
            val ingredient = call.receive<IngredientDto>()
            val createIngredient = ingredientService.createIngredient(ingredient)
            call.respond(createIngredient)
        }

        put("/{id}"){}

        delete("/{id}"){}
    }
}