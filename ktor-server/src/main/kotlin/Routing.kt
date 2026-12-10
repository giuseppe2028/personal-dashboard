package com.kotlin

import config.JWT_AUTH_NAME
import config.JwtConfig
import config.configureAuth
import config.configureCORS
import config.configureLogging
import config.configureStatusPages
import controller.authProtectedRoutes
import controller.authPublicRoutes
import controller.balanceRoutes
import controller.cashFlowRoutes
import controller.ingredientRoutes
import controller.mealRoutes
import controller.shoppingRoutes
import di.configureDependencies
import io.ktor.server.application.*
import io.ktor.server.auth.authenticate
import io.ktor.server.plugins.di.dependencies
import io.ktor.server.response.respond
import io.ktor.server.routing.get
import io.ktor.server.routing.routing
import service.AuthService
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

    val jwtConfig: JwtConfig by dependencies
    val authService: AuthService by dependencies
    val ingredientService: IngredientService by dependencies
    val mealService: MealService by dependencies
    val shoppingService: ShoppingService by dependencies
    val cashFlowService: CashFlowService by dependencies
    val balanceService: BalanceService by dependencies

    configureAuth(jwtConfig)

    routing {
        // Uniche rotte pubbliche: healthcheck + login/setup iniziale
        get("/health") {
            call.respond(mapOf("status" to "ok"))
        }
        authPublicRoutes(authService)

        // Tutte le API applicative richiedono JWT Bearer valido
        authenticate(JWT_AUTH_NAME) {
            authProtectedRoutes(authService)
            ingredientRoutes(ingredientService)
            mealRoutes(mealService)
            shoppingRoutes(shoppingService)
            cashFlowRoutes(cashFlowService)
            balanceRoutes(balanceService)
        }
    }
}
