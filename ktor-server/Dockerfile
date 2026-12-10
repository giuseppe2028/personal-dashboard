# ── Stage 1: Build distribution with Gradle Wrapper (Java 21) ─────────────────
FROM eclipse-temurin:21-jdk AS builder
WORKDIR /app

COPY gradlew settings.gradle.kts build.gradle.kts gradle.properties ./
COPY gradle ./gradle
RUN chmod +x gradlew

# Warm up dependency cache
RUN ./gradlew dependencies --no-daemon || true

COPY src ./src
RUN ./gradlew installDist --no-daemon -x test

# ── Stage 2: Lightweight non-root JRE runtime tuned for Render Free (512 MB) ──
FROM eclipse-temurin:21-jre
WORKDIR /app

RUN useradd --system --create-home --shell /usr/sbin/nologin appuser

COPY --from=builder --chown=appuser:appuser /app/build/install/ktor-server ./

USER appuser

ENV PORT=8080
ENV JAVA_OPTS="-XX:MaxRAMPercentage=70.0 -XX:+UseSerialGC -Djava.security.egd=file:/dev/./urandom"

EXPOSE 8080

CMD ["sh", "-c", "exec ./bin/ktor-server"]
