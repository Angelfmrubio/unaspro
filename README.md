# UñasPro — citas y seguimiento de clientas

App web para un salón de uñas. Dos caras:

- **Pública** (`/`): servicios con precio, galería de trabajos, pedir cita eligiendo día y hora, y botón de WhatsApp del salón.
- **Panel de la manicurista** (`/admin`): seguimiento de clientas (quién está para volver, a quién escribirle hoy, quién no ha vuelto), agenda del día y de la semana, clientas con historial, servicios y precios, fotos de trabajos y ajustes.

## Cómo está hecho

- HTML, CSS y JavaScript sin compilación, móvil primero.
- Funciones serverless en `api/` (Node).
- Los datos se guardan en un solo documento JSON cifrado (AES-256-GCM) en Vercel Blob. La clave de cifrado va en la variable de entorno `CLAVE_DATOS`.
- Las fotos de trabajos se suben a Vercel Blob.
- El panel se protege con una clave. En una instalación nueva, la primera vez que se entra se crea la clave (mínimo 4 caracteres); después se cambia en Ajustes.

## Desarrollo local

```bash
npm install
node dev-server.mjs     # http://localhost:4321  (datos en /tmp/unaspro-estado.json)
```

## Despliegue

```bash
vercel --prod
```

Variables de entorno necesarias en el proyecto de Vercel:

- `BLOB_READ_WRITE_TOKEN` — la crea Vercel al conectar un almacén Blob.
- `CLAVE_DATOS` — 32 bytes en hexadecimal (64 caracteres), la clave de cifrado de los datos.

## Recordatorios

La app calcula la fecha de retoque (21 días por defecto, ajustable) desde la última visita atendida y arma el mensaje de WhatsApp para cada clienta. **No envía nada sola**: la manicurista toca "Escribir" y lo manda desde su WhatsApp.
