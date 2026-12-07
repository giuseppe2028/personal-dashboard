package com.kotlin

import config.DatabaseFactory
import io.ktor.client.request.get
import io.ktor.client.statement.bodyAsText
import io.ktor.http.HttpStatusCode
import io.ktor.server.testing.testApplication
import kotlin.test.Test
import kotlin.test.assertContains
import kotlin.test.assertEquals

class DbConfigTest {

    @Test
    fun `parsePostgresUrl converts Neon postgresql URI into JDBC URL and credentials`() {
        val neonUrl =
            "postgresql://neondb_owner:s3cr%40tPass@ep-cool-pine-123456.eu-central-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require"
        val parsed = DatabaseFactory.parsePostgresUrl(neonUrl, fallbackUser = null, fallbackPassword = null)

        assertEquals(
            "jdbc:postgresql://ep-cool-pine-123456.eu-central-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require",
            parsed.jdbcUrl
        )
        assertEquals("neondb_owner", parsed.username)
        assertEquals("s3cr@tPass", parsed.password)
    }

    @Test
    fun `parsePostgresUrl adds sslmode=require for remote postgres URLs without query params`() {
        val url = "postgres://alice:wonderland@db.example.com:5432/appdb"
        val parsed = DatabaseFactory.parsePostgresUrl(url, fallbackUser = null, fallbackPassword = null)

        assertEquals("jdbc:postgresql://db.example.com:5432/appdb?sslmode=require", parsed.jdbcUrl)
        assertEquals("alice", parsed.username)
        assertEquals("wonderland", parsed.password)
    }

    @Test
    fun `parsePostgresUrl passes through jdbc postgresql URL unchanged`() {
        val url = "jdbc:postgresql://localhost:5432/localdb"
        val parsed = DatabaseFactory.parsePostgresUrl(url, fallbackUser = "u", fallbackPassword = "p")

        assertEquals(url, parsed.jdbcUrl)
        assertEquals("u", parsed.username)
        assertEquals("p", parsed.password)
    }

    @Test
    fun `GET health returns 200 OK`() = testApplication {
        configure()
        val response = client.get("/health")
        assertEquals(HttpStatusCode.OK, response.status)
        assertContains(response.bodyAsText(), "\"status\":\"ok\"")
    }
}
