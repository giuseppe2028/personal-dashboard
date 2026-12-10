package com.kotlin

import io.ktor.client.request.get
import io.ktor.http.HttpStatusCode
import io.ktor.server.testing.testApplication
import kotlin.test.*

class ServerTest {

    @Test
    fun `unauthenticated meals endpoint returns 401 and public health returns 200`() = testApplication {
        configure()
        assertEquals(HttpStatusCode.OK, client.get("/health").status)
        assertEquals(HttpStatusCode.OK, client.get("/api/auth/status").status)
        assertEquals(HttpStatusCode.Unauthorized, client.get("/meals").status)
    }
}
