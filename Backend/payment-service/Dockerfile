# ---------- Étape 1 : build (Maven + JDK 17) ----------
FROM maven:3.9-eclipse-temurin-17 AS build
WORKDIR /app
# Dépendances d'abord (mises en cache tant que le pom.xml ne change pas)
COPY pom.xml .
RUN mvn -q -B dependency:go-offline
# Puis le code source
COPY src ./src
RUN mvn -q -B package -DskipTests

# ---------- Étape 2 : exécution (JRE 17 léger) ----------
FROM eclipse-temurin:17-jre
WORKDIR /app
# Utilisateur non-root
RUN useradd -r -u 1001 spring && mkdir -p /data && chown spring /data
USER spring
COPY --from=build /app/target/*.jar app.jar
EXPOSE 8084
ENTRYPOINT ["java", "-jar", "/app/app.jar"]
