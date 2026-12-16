# Etapa 1: compilación Maven (target Java 17)
FROM maven:3.9.9-eclipse-temurin-17 AS build
WORKDIR /app
COPY pom.xml .
RUN mvn -B -q dependency:go-offline
COPY src ./src
RUN mvn -B package -DskipTests

# Etapa 2: imagen de ejecución mínima sin secretos incrustados
FROM eclipse-temurin:17-jre-alpine
WORKDIR /app
RUN addgroup -S app && adduser -S app -G app
COPY --from=build /app/target/backend-*.jar /app/app.jar
USER app
EXPOSE 8080
# Las credenciales (TIDB_PASSWORD, TIDB_TRUSTSTORE_URL, TIDB_TRUSTSTORE_PASSWORD, JWT_SECRET, DNI_API_*)
# deben inyectarse exclusivamente en tiempo de ejecución mediante variables de entorno del proveedor cloud.
ENTRYPOINT ["java", "-XX:+UseContainerSupport", "-XX:MaxRAMPercentage=75.0", "-jar", "/app/app.jar"]
