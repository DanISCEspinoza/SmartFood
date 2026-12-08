# SmartFood — Pedidos anticipados para la cafetería escolar

SmartFood es una aplicación móvil para que los estudiantes consulten el menú de la cafetería, preparen pedidos, realicen pagos de demostración y recojan sus alimentos mediante un folio. El personal de cafetería puede consultar pedidos recibidos y actualizar su estado.

## Tecnologías y arquitectura

| Componente | Tecnología | Función |
| --- | --- | --- |
| Aplicación móvil | React Native, Expo Router y TypeScript | Pantallas de estudiantes y personal |
| Organización del frontend | MVVM | Separa vistas, ViewModels, servicios y modelos |
| API | Node.js y Express | Autenticación, pedidos, pagos y estados |
| Base de datos | MySQL 8.4 | Almacena usuarios, productos, pedidos y pagos |
| Contenedores | Docker y Docker Compose | Ejecuta la API y MySQL de forma reproducible |
| Almacenamiento local | AsyncStorage y SecureStore | Caché, carrito, pendientes y token de sesión |

**Arquitectura de la demostración:**

```text
Expo Go en el teléfono
      |
      | HTTP/JSON — http://IP_DE_LA_PC:3000
      v
API Express (contenedor «api»)
      |
      | Red interna de Docker — DB_HOST=db:3306
      v
MySQL 8.4 (contenedor «db»)
      |
      v
Volumen persistente smartfood_mysql_data
```

> La aplicación móvil **no** se ejecuta dentro de Docker. Docker contiene el backend y MySQL. El teléfono se conecta a la IP local de la computadora que ejecuta Docker, no al nombre interno `db`.

## Funcionalidades principales

- Registro e inicio de sesión con JWT; roles de cliente, empleado y administrador.
- Catálogo, carrito, registro de pedidos y folios.
- Pagos **de demostración** con tarjeta simulada y saldo; no procesa cargos bancarios reales.
- Recepción de pedidos en cafetería y cambios de estado: `pendiente_pago → recibido → en_preparacion → listo → entregado`.
- Consulta de pedidos propios, con control de acceso por usuario.
- Operación offline-first parcial: catálogo y pedidos en caché, carrito persistente y pedidos pendientes para sincronizar. La confirmación del servidor y el pago requieren conexión.
- Claves de idempotencia para evitar duplicar pedidos o pagos en reintentos.

## Requisitos

- Windows con Docker Desktop y WSL 2 habilitado (o un equipo con Docker Engine y Compose v2).
- Node.js y npm para ejecutar Expo en la computadora.
- Expo Go en el celular, conectado a la misma red local que la computadora para las pruebas por Wi-Fi.
- Un respaldo SQL **privado** de SmartFood para cargar las tablas y datos de demostración en el MySQL de Docker.

## 1. Preparar variables de entorno

El repositorio contiene archivos `.env.example` sin contraseñas reales. En la carpeta principal, crear `.env` a partir de `.env.example`; dentro de `backend/`, crear `backend/.env` a partir de `backend/.env.example`.

En **CMD** de Windows, desde la raíz del proyecto:

```cmd
if not exist .env copy .env.example .env
if not exist backend\.env copy backend\.env.example backend\.env
```

Si acabas de crearlos, editar sus valores de ejemplo. **Si los `.env` ya existen y el proyecto funciona, conservarlos sin sobrescribirlos.**

**`.env` (raíz):**

```dotenv
MYSQL_DATABASE=smartfood
MYSQL_PASSWORD=REEMPLAZAR_CON_CLAVE_PRIVADA
MYSQL_ROOT_PASSWORD=REEMPLAZAR_CON_OTRA_CLAVE_PRIVADA
```

**`backend/.env`:** debe tener un `JWT_SECRET` fuerte y las variables `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_NAME` y `DB_PASSWORD`. Al iniciar con Compose, `DB_HOST=db`, `DB_PORT=3306`, `DB_NAME`, `DB_USER` y `DB_PASSWORD` reciben los valores del archivo `compose.yaml` y del `.env` de la raíz. **No compartir ni subir ningún `.env` real.**

## 2. Iniciar los contenedores

Desde la raíz del repositorio:

```cmd
docker compose config -q
docker compose up -d --build
docker compose ps
```

Se esperan dos servicios en ejecución: `api` y `db`; el segundo debe aparecer como **healthy**.

Comprobar que Express está iniciado:

```cmd
curl http://localhost:3000/
```

> El primer arranque crea una base MySQL independiente y vacía. Para iniciar sesión y consultar pedidos es necesario cargar el esquema y los datos de demostración.

## 3. Importar una copia de la base de datos

Exportar desde MySQL Workbench una copia privada del esquema, incluyendo estructura y datos, usando **Server → Data Export → Dump Structure and Data**. No almacenar respaldos con usuarios reales en GitHub.

Desde CMD, en la raíz del proyecto, copiar el respaldo al servicio `db` (sustituir la ruta):

```cmd
docker compose cp "C:\RUTA\AL\RESPALDO\SmartFood.sql" db:/tmp/smartfood_backup.sql
```

Abrir el cliente MySQL dentro de Docker:

```cmd
docker compose exec db mysql -u root -p
```

Introducir la contraseña **`MYSQL_ROOT_PASSWORD` del `.env` de Docker** y ejecutar:

```sql
USE smartfood;
SOURCE /tmp/smartfood_backup.sql;
SHOW TABLES;
SELECT idPedido, folio, estado FROM pedidos ORDER BY idPedido DESC LIMIT 5;
```

Si el respaldo contiene instrucciones `USE` o `CREATE DATABASE`, comprobar al finalizar que las tablas quedaron en el esquema configurado en `MYSQL_DATABASE`.

### Atención: mayúsculas y minúsculas en Linux

El MySQL de Docker en Linux puede distinguir entre `detallePedido` y `detallepedido` (`lower_case_table_names = 0`). Algunos respaldos generados desde MySQL en Windows importan las tablas con nombres completamente en minúsculas. Si `SHOW TABLES;` muestra **exactamente** los nombres inferiores siguientes, ejecutar **una sola vez**:

```sql
RENAME TABLE
  `detallepedido` TO `detallePedido`,
  `cuentassaldo` TO `cuentasSaldo`,
  `movimientossaldo` TO `movimientosSaldo`,
  `historialestadospedido` TO `historialEstadosPedido`;
```

**No repetir el `RENAME TABLE` si los nombres ya están corregidos.** Esta corrección fue necesaria durante la prueba de Docker de SmartFood y permitió volver a consultar «Mis pedidos» sin modificar Express.

Salir con `exit;` y comprobar la comunicación API–BD:

```cmd
curl http://localhost:3000/prueba-db
curl http://localhost:3000/productos
```

En la prueba realizada, `/prueba-db` respondió `"conectado":true` y `/productos` devolvió los productos del catálogo.

## 4. Ejecutar la aplicación móvil

Mantener Docker Desktop, los contenedores `api` y `db`, y el servicio Expo activos. Desde la raíz del proyecto:

```cmd
npm ci
npx expo start -c
```

Abrir la app mediante **Expo Go** en un teléfono de la misma red.

**Importante:** varios servicios actuales de la aplicación usan una URL local del tipo `http://192.168.1.204:3000`. Si la IP del equipo anfitrión cambia o se clona el repositorio en otra computadora, actualizar las URLs utilizadas por los servicios móviles. Se puede consultar la IPv4 en Windows con `ipconfig`. **No utilizar `http://db:3306` desde Expo Go**: ese nombre solo existe dentro de la red Docker.

## 5. Guion de demostración

1. Iniciar sesión como estudiante y consultar el catálogo.
2. Añadir productos al carrito, crear un pedido, obtener su folio y confirmar un **pago simulado**.
3. Iniciar sesión con una cuenta autorizada de cafetería; abrir «Pedidos de cafetería» y avanzar el pedido de `recibido` a `en_preparacion`, `listo` y `entregado`.
4. Iniciar sesión como estudiante y consultar «Mis pedidos» para visualizar los cambios.
5. Demostrar offline-first: consultar el catálogo en caché, conservar el carrito y guardar un pedido sin conexión. Al recuperar el servidor, sincronizar para obtener el folio y **solo entonces** pagar.

**No publicar correos ni contraseñas de las cuentas de demostración en este README.** Los permisos de empleado se comprueban en el servidor, no solo ocultando botones en la app.

## 6. Comprobar persistencia y mantenimiento de Docker

La base usa un volumen nombrado de Docker. La persistencia se comprobó con:

```cmd
docker compose down
docker compose up -d
docker compose ps
```

Después de reiniciar se seguían mostrando pedidos anteriores, incluido `SF-000016`.

Comandos útiles:

```cmd
docker compose logs --tail 80 api
docker compose logs --tail 80 db
docker compose stop
docker compose up -d
docker compose down
```

**No ejecutar `docker compose down -v`** sobre una base que se quiera conservar, porque elimina también los volúmenes de datos.

Si se modifica el código del backend que se copia en la imagen, reconstruir con `docker compose up -d --build`.

## Seguridad y entrega

- Nunca subir `.env`, claves JWT, contraseñas ni respaldos SQL privados al repositorio.
- Sí incluir `Dockerfile`, `.dockerignore`, `compose.yaml`, los dos `.env.example` y este `README.md`.
- La importación del respaldo es un paso manual para quien quiera reproducir la demostración; el respaldo privado no se distribuye en un repositorio público.
- Los pagos con tarjeta son **simulaciones académicas**; no se integra una pasarela bancaria real.

---

**Proyecto:** SmartFood · Programación Móvil I · Proyecto integrador académico.
