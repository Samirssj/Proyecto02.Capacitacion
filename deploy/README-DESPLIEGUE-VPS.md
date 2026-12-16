# Guía de Despliegue Manual en Hostinger VPS KVM 2 (Ubuntu + Nginx)

**Dominio destino:** `https://capacitacion.openlms.tech`  
**Puerto interno Spring Boot:** `127.0.0.1:8090`  
**Base de datos:** TiDB Cloud (`capacitacion_db`) con TLS `VERIFY_IDENTITY` + `tidb.p12`  
**Aislamiento:** No modifica `openlms.tech`, sus cookies ni su virtual host.

---

## 1. Requisitos previos en DNS y Ubuntu

1. Crear registro DNS `A` en tu panel de dominio apuntando `capacitacion.openlms.tech` a la IPv4 pública de tu VPS Hostinger.
2. En el VPS Ubuntu (vía SSH manual):
   ```bash
   sudo apt update
   sudo apt install -y openjdk-17-jdk-headless maven nginx certbot python3-certbot-nginx curl git
   ```
3. Instalar **Node.js 24 LTS** (para compilar el frontend en el VPS o compilar en tu equipo y subir `dist/`):
   ```bash
   curl -fsSL https://deb.nodesource.com/setup_24.x | sudo -E bash -
   sudo apt install -y nodejs
   java -version
   mvn -version
   node -v
   npm -v
   ```
4. Crear usuario dedicado y estructura de carpetas:
   ```bash
   sudo useradd --system --shell /usr/sbin/nologin --home-dir /opt/capacitacion capacitacion
   sudo mkdir -p /opt/capacitacion/releases /etc/capacitacion/certs /var/www/capacitacion/releases /var/www/certbot
   sudo chown -R capacitacion:capacitacion /opt/capacitacion /etc/capacitacion
   ```

---

## 2. Verificación de migraciones antes de desplegar

- Las migraciones `V1__platform.sql` y `V2__institution.sql` **ya están aplicadas** en `capacitacion_db`.
- **No existe ninguna migración `V3` pendiente** para esta versión.
- Al arrancar con `SPRING_PROFILES_ACTIVE=prod`, Hibernate ejecuta `spring.jpa.hibernate.ddl-auto=validate` y `spring.sql.init.mode=never` (nunca recrea ni modifica tablas).

---

## 3. Transferencia segura del truststore `tidb.p12` (sin subirlo a Git)

### Opción A — Transferir desde tu equipo Windows vía `scp`
```powershell
scp "c:\Users\ACER\Documents\proyecto-capacitacion-DB\capacitacion\tidb.p12" usuario@TU_IP_VPS:/tmp/tidb.p12
```
Luego en el VPS:
```bash
sudo mv /tmp/tidb.p12 /etc/capacitacion/certs/tidb.p12
sudo chown capacitacion:capacitacion /etc/capacitacion/certs/tidb.p12
sudo chmod 600 /etc/capacitacion/certs/tidb.p12
```

### Opción B — Generar `tidb.p12` directamente en el VPS desde ISRG Root X1
```bash
curl -fsSL https://letsencrypt.org/certs/isrgrootx1.pem -o /tmp/isrgrootx1.pem
keytool -printcert -file /tmp/isrgrootx1.pem | grep -i SHA256
# Verificar huella oficial: 96:BC:EC:06:26:49:76:F3:74:60:77:9A:CF:28:C5:A7:CF:E8:A3:C0:AA:E1:1A:8F:FC:EE:05:C0:BD:DF:08:C6
sudo keytool -importcert -noprompt -alias tidb-ca \
  -file /tmp/isrgrootx1.pem \
  -keystore /etc/capacitacion/certs/tidb.p12 \
  -storetype PKCS12
sudo rm -f /tmp/isrgrootx1.pem
sudo chown capacitacion:capacitacion /etc/capacitacion/certs/tidb.p12
sudo chmod 600 /etc/capacitacion/certs/tidb.p12
```

---

## 4. Configurar variables de entorno de producción

```bash
sudo cp /opt/capacitacion/repo/deploy/backend.env.example /etc/capacitacion/backend.env
sudo chown capacitacion:capacitacion /etc/capacitacion/backend.env
sudo chmod 600 /etc/capacitacion/backend.env
sudo nano /etc/capacitacion/backend.env
```
Generar un `JWT_SECRET` fuerte en Ubuntu (48 bytes Base64):
```bash
openssl rand -base64 48
```
Completa `TIDB_PASSWORD`, `TIDB_TRUSTSTORE_PASSWORD`, `JWT_SECRET` y (solo cuando autorices activar RF02) `DNI_API_ENABLED=true` + `DNI_API_TOKEN`.

---

## 5. Clonar repositorio y compilar Backend + Frontend

```bash
sudo git clone https://github.com/Samirssj/Proyecto02.Capacitacion.git /opt/capacitacion/repo
RELEASE=$(date +%Y%m%d%H%M)

# Compilar Backend (Java 17)
cd /opt/capacitacion/repo/backend
mvn -B clean package -DskipTests
sudo mkdir -p /opt/capacitacion/releases/$RELEASE
sudo cp target/backend-*.jar /opt/capacitacion/releases/$RELEASE/backend.jar
sudo ln -sfn /opt/capacitacion/releases/$RELEASE /opt/capacitacion/current
sudo chown -R capacitacion:capacitacion /opt/capacitacion/releases/$RELEASE

# Compilar Frontend (rutas relativas /api, sin localhost:8080)
cd /opt/capacitacion/repo/frontend
npm ci
npm run build
sudo mkdir -p /var/www/capacitacion/releases/$RELEASE
sudo cp -r dist/* /var/www/capacitacion/releases/$RELEASE/
sudo ln -sfn /var/www/capacitacion/releases/$RELEASE /var/www/capacitacion/dist
```

---

## 6. Instalar servicio systemd y verificar puerto interno `127.0.0.1:8090`

```bash
sudo cp /opt/capacitacion/repo/deploy/systemd/capacitacion-backend.service /etc/systemd/system/capacitacion-backend.service
sudo chmod 644 /etc/systemd/system/capacitacion-backend.service
sudo systemctl daemon-reload
sudo systemctl enable --now capacitacion-backend.service
sudo systemctl status capacitacion-backend.service --no-pager

# Comprobar que escucha solo en loopback 127.0.0.1:8090 y responde HTTP 200
ss -tlnp | grep 8090
curl -i http://127.0.0.1:8090/api/offerings
```

---

## 7. Configurar Nginx y SSL con Let's Encrypt

1. Copiar el archivo de Nginx **exclusivo** para `capacitacion.openlms.tech`:
   ```bash
   sudo cp /opt/capacitacion/repo/deploy/nginx/capacitacion.openlms.tech.conf /etc/nginx/sites-available/capacitacion.openlms.tech
   sudo ln -sfn /etc/nginx/sites-available/capacitacion.openlms.tech /etc/nginx/sites-enabled/capacitacion.openlms.tech
   ```
2. Antes del primer certificado SSL, emite el certificado con Certbot (modo webroot o temporal HTTP):
   ```bash
   sudo certbot certonly --webroot -w /var/www/certbot -d capacitacion.openlms.tech
   # Alternativa interactiva automatica de Nginx:
   # sudo certbot --nginx -d capacitacion.openlms.tech
   ```
3. Validar sintaxis de Nginx (comprobando que `openlms.tech` sigue intacto) y recargar:
   ```bash
   sudo nginx -t
   sudo systemctl reload nginx
   ```
4. Verificar HTTPS, cookies independientes (`cap_session`, `cap_xsrf`) y SPA:
   ```bash
   curl -I https://capacitacion.openlms.tech/
   curl -i https://capacitacion.openlms.tech/api/offerings
   ```

---

## 8. Actualización controlada y Rollback

### Actualización sin pérdida de estado
```bash
cd /opt/capacitacion/repo
sudo git pull --ff-only origin main
RELEASE=$(date +%Y%m%d%H%M)

cd /opt/capacitacion/repo/backend && mvn -B clean package -DskipTests
sudo mkdir -p /opt/capacitacion/releases/$RELEASE
sudo cp target/backend-*.jar /opt/capacitacion/releases/$RELEASE/backend.jar
sudo ln -sfn /opt/capacitacion/releases/$RELEASE /opt/capacitacion/current
sudo chown -R capacitacion:capacitacion /opt/capacitacion/releases/$RELEASE
sudo systemctl restart capacitacion-backend.service

cd /opt/capacitacion/repo/frontend && npm ci && npm run build
sudo mkdir -p /var/www/capacitacion/releases/$RELEASE
sudo cp -r dist/* /var/www/capacitacion/releases/$RELEASE/
sudo ln -sfn /var/www/capacitacion/releases/$RELEASE /var/www/capacitacion/dist
sudo systemctl reload nginx
```

### Rollback inmediato a versión anterior
```bash
ls -lt /opt/capacitacion/releases
PREV=<TIMESTAMP_ANTERIOR>
sudo ln -sfn /opt/capacitacion/releases/$PREV /opt/capacitacion/current
sudo ln -sfn /var/www/capacitacion/releases/$PREV /var/www/capacitacion/dist
sudo systemctl restart capacitacion-backend.service
sudo systemctl reload nginx
```
