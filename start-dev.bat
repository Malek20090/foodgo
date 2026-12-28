@echo off
REM ===== FoodGo : lancement de l'environnement de dev =====
REM --- Java 17 : chacun met SON chemin dans start-dev.local.bat (fichier ignore par Git) ---
REM     Exemple de contenu :  set JAVA_HOME=C:\Program Files\Java\jdk-17
if exist "%~dp0start-dev.local.bat" call "%~dp0start-dev.local.bat"
if defined JAVA_HOME set "PATH=%JAVA_HOME%\bin;%PATH%"
where java >nul 2>&1 || (echo [ERREUR] Java introuvable. Installe un JDK 17 ou cree start-dev.local.bat avec : set JAVA_HOME=C:\chemin\vers\jdk-17 & pause & exit /b 1)
java -version 2>&1 | findstr /C:"version \"17" >nul || echo [ATTENTION] Java 17 non detecte : verifie JAVA_HOME dans start-dev.local.bat
docker info >nul 2>&1 || (echo [ERREUR] Docker ne repond pas : lance Docker Desktop puis relance ce script. & pause & exit /b 1)
set ROOT=%~dp0Backend

REM Theme de connexion FoodGo : infra\keycloak-theme (si le conteneur existait deja sans le theme : docker rm -f foodgo-keycloak)
echo [0/6] Keycloak (Docker, port 8180)...
docker start foodgo-keycloak >nul 2>&1 || docker run -d --name foodgo-keycloak -p 8180:8080 -e KC_BOOTSTRAP_ADMIN_USERNAME=admin -e KC_BOOTSTRAP_ADMIN_PASSWORD=admin -v "%~dp0infra\keycloak:/opt/keycloak/data/import" -v "%~dp0infra\keycloak-theme\foodgo:/opt/keycloak/themes/foodgo" quay.io/keycloak/keycloak:26.4 start-dev --import-realm

echo [1/6] RabbitMQ (Docker)...
docker start foodgo-rabbitmq >nul 2>&1 || docker run -d --name foodgo-rabbitmq -p 5672:5672 -p 15672:15672 rabbitmq:4-management

echo [1b] Zipkin (Docker, port 9411 : tracing distribue)...
docker start foodgo-zipkin >nul 2>&1 || docker run -d --name foodgo-zipkin -p 9411:9411 openzipkin/zipkin

echo [1c] MongoDB (Docker, tracking de delivery-service)...
docker start foodgo-mongo >nul 2>&1 || docker run -d --name foodgo-mongo -p 27017:27017 mongo:7

echo [2/6] Eureka Server (8761)...
start "Eureka 8761" cmd /k "cd /d %ROOT%\eureka-server && mvnw.cmd spring-boot:run"
timeout /t 20 /nobreak >nul

echo [3/6] Config Server (8888)...
start "Config 8888" cmd /k "cd /d %ROOT%\config-server && mvnw.cmd spring-boot:run"
timeout /t 20 /nobreak >nul

echo [3b] restaurant-service (8081)...
start "restaurant-service 8081" cmd /k "cd /d %ROOT%\restaurant-service && mvnw.cmd spring-boot:run"
timeout /t 15 /nobreak >nul

echo [4/6] order-service (8082, plats reels via restaurant-service)...
start "order-service 8082" cmd /k "cd /d %ROOT%\order-service && mvnw.cmd spring-boot:run"
timeout /t 15 /nobreak >nul

echo [5/6] payment-service (8084)...
start "payment-service 8084" cmd /k "cd /d %ROOT%\payment-service && mvnw.cmd spring-boot:run"

echo [6/6] reclamation-service (8088, NestJS - MySQL XAMPP doit tourner sur 3306)...
start "reclamation-service 8088" cmd /k "cd /d %ROOT%\reclamation-service && (if not exist node_modules npm install) && npm run start:dev"

echo [6b] recrutement-service (8089)...
start "recrutement-service 8089" cmd /k "cd /d %ROOT%\recrutement-service && mvnw.cmd spring-boot:run"

echo [6d] review-service (8086)...
start "review-service 8086" cmd /k "cd /d %ROOT%\review-service && mvnw.cmd spring-boot:run"

echo [6c] delivery-service (8083, FastAPI - Python 3.12 requis)...
start "delivery-service 8083" cmd /k "cd /d %ROOT%\delivery-service && (if not exist .venv (python -m venv .venv && .venv\Scripts\pip install -r requirements.txt)) && .venv\Scripts\python -m uvicorn main:app --port 8083"

echo [6e] notification-service (8087)...
start "notification-service 8087" cmd /k "cd /d %ROOT%\notification-service && mvnw.cmd spring-boot:run"

echo [7/7] API Gateway (8080) : point d'entree unique du front...
start "api-gateway 8080" cmd /k "cd /d %ROOT%\api-gateway && mvnw.cmd spring-boot:run"

echo.
echo Tout est lance. Attendre ~1 minute puis ouvrir :
echo   Front    : http://localhost:4200  (npm start, passe par la Gateway 8080)
echo   Eureka   : http://localhost:8761
echo   Swagger  : http://localhost:8081/swagger-ui.html  8082  8084  (meme chemin)
echo   RabbitMQ : http://localhost:15672  (guest / guest)
echo   Zipkin   : http://localhost:9411  (traces)
echo   Keycloak : http://localhost:8180  (admin / admin)
pause
