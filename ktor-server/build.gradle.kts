plugins {
    alias(libs.plugins.kotlin.jvm)
    alias(ktorLibs.plugins.ktor)
    alias(libs.plugins.kotlin.serialization)
}

group = "com.kotlin"
version = "1.0.0-SNAPSHOT"

application {
    mainClass = "io.ktor.server.netty.EngineMain"
}

tasks.named<JavaExec>("run") {
    val envFile = file(".env")
    if (envFile.exists()) {
        envFile.readLines()
            .map { it.trim() }
            .filter { it.isNotEmpty() && !it.startsWith("#") && it.contains("=") }
            .forEach { line ->
                val idx = line.indexOf('=')
                val key = line.substring(0, idx).trim()
                val value = line.substring(idx + 1).trim().removeSurrounding("\"").removeSurrounding("'")
                if (key.isNotEmpty() && System.getenv(key) == null) {
                    environment(key, value)
                }
            }
    }
}

kotlin {
    jvmToolchain(21)
}


dependencies {
    // Ktor Dependency Injection
    implementation(ktorLibs.server.di)

    // Ktor Serialization
    implementation(ktorLibs.serialization.kotlinx.json)

    // Ktor Server
    implementation(ktorLibs.server.config.yaml)
    implementation(ktorLibs.server.contentNegotiation)
    implementation(ktorLibs.server.core)
    implementation(ktorLibs.server.netty)
    implementation(ktorLibs.server.statusPages)
    implementation(ktorLibs.server.cors)

    // Ktor Client
    implementation(ktorLibs.client.contentNegotiation)
    implementation(ktorLibs.client.core)
    implementation(ktorLibs.client.cio)

    // Database
    implementation(libs.exposed.core)
    implementation(libs.exposed.jdbc)
    implementation(libs.exposed.dao)
    implementation(libs.sqlite.jdbc)
    implementation(libs.postgresql)
    implementation(libs.hikaricp)

    // Logging
    implementation(libs.logback.classic)

    // Additional dependencies
    implementation("io.ktor:ktor-server-call-logging:3.6.0")
    implementation("io.ktor:ktor-server-auth:3.6.0")
    implementation("io.ktor:ktor-server-auth-jwt:3.6.0")
    implementation("org.mindrot:jbcrypt:0.4")
    implementation("org.jetbrains.exposed:exposed-kotlin-datetime:1.3.1")
    implementation("org.apache.commons:commons-csv:1.14.1")

    // Tests
    testImplementation(kotlin("test"))
    testImplementation(ktorLibs.server.testHost)
}

