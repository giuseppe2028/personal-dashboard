package com.kotlin

import io.ktor.client.request.get
import io.ktor.http.HttpStatusCode
import io.ktor.server.testing.testApplication
import kotlin.test.*

class ServerTest {

    @Test
    fun `test meals endpoint`() = testApplication {
        // loads default configuration
        configure()
        // verify meals endpoint returns 200
        assertEquals(HttpStatusCode.OK, client.get("/meals").status)
    }

}
