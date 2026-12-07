package com.kotlin

import config.configureCORS
import config.configureLogging
import config.configureStatusPages
import controller.balanceRoutes
import controller.cashFlowRoutes
import controller.ingredientRoutes
import controller.mealRoutes
import controller.shoppingRoutes
import di.configureDependencies
import io.ktor.server.application.*
import io.ktor.server.plugins.di.dependencies
import io.ktor.server.response.respond
import io.ktor.server.routing.get
import io.ktor.server.routing.routing
import service.BalanceService
import service.CashFlowService
import service.IngredientService
import service.MealService
import service.ShoppingService

fun Application.module() {
    configureDependencies()
    configureLogging()
    configureStatusPages()
    configureCORS()
    val ingredientService: IngredientService by dependencies
    val mealService: MealService by dependencies
    val shoppingService: ShoppingService by dependencies
    val cashFlowService: CashFlowService by dependencies
    val balanceService: BalanceService by dependencies
    routing {
        get("/health") {
            call.respond(mapOf("status" to "ok"))
        }
        ingredientRoutes(ingredientService)
        mealRoutes(mealService)
        shoppingRoutes(shoppingService)
        cashFlowRoutes(cashFlowService)
        balanceRoutes(balanceService)
    }
}
