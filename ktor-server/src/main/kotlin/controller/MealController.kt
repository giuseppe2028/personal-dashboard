package controller

import dto.CreateMealDto
import dto.MealDto
import io.ktor.http.HttpStatusCode
import io.ktor.server.request.receive
import io.ktor.server.response.respond
import io.ktor.server.routing.Route
import io.ktor.server.routing.delete
import io.ktor.server.routing.get
import io.ktor.server.routing.post
import io.ktor.server.routing.put
import io.ktor.server.routing.route
import service.MealService

fun Route.mealRoutes(mealService: MealService) {
    route("/meals") {
        get {
            val meals = mealService.getAllMeals()
            call.respond(meals)
        }
        get("/{id}") {
            val id = call.parameters["id"]?.toIntOrNull()
                ?: return@get call.respond(HttpStatusCode.BadRequest, mapOf("error" to "Invalid id"))
            val meal = mealService.getMealById(id)
            call.respond(meal)
        }
        post {
            val meal = call.receive<CreateMealDto>()
            val createdMeal = mealService.createMeal(meal)
            call.respond(HttpStatusCode.Created, createdMeal)
        }
        put("/{id}") {
            val mealId = call.parameters["id"]?.toIntOrNull()
                ?: return@put call.respond(HttpStatusCode.BadRequest, mapOf("error" to "Invalid id"))
            val meal = call.receive<MealDto>()
            val mealUpdate = mealService.updateMeal(mealId, meal)
            call.respond(mealUpdate)
        }
        delete("/{id}") {
            val mealId = call.parameters["id"]?.toIntOrNull()
                ?: return@delete call.respond(HttpStatusCode.BadRequest, mapOf("error" to "Invalid id"))
            mealService.deleteMeal(mealId)
            call.respond(HttpStatusCode.NoContent)
        }
    }
}
