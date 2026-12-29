# Portal interno de Óptica Solmar

Comunicados, documentos y festejos para las sucursales, con un panel para RRHH.
React 19, TypeScript, Vite y Tailwind 4. Los datos están en Firebase (Firestore y Authentication) y el sitio, en Netlify.

## Cómo funciona el acceso

- Cada **sucursal** ingresa con su código. Ve lo publicado para todas y lo suyo.
- **RRHH** ingresa con correo y contraseña, y puede publicar, editar y borrar.
- Los permisos los controla la base de datos con `firestore.rules`, no la pantalla.
- El código lo comparte todo el equipo de la sucursal: **no publicar recibos ni datos personales**.

## Puesta en marcha de esta versión

El orden importa. Hacelo en un momento de poco uso.

1. **Copia de seguridad.** Bajá los documentos importantes del portal actual.
2. **Activar el ingreso.** En la consola de Firebase, Authentication > Método de acceso, tiene que estar habilitado **Correo electrónico/contraseña**. El proyecto de Firebase se llama `botfinanzas` y puede tener otras aplicaciones: no desactives Google ni la creación de cuentas sin revisar quién los usa. Una cuenta creada por fuera del script no tiene permisos en el portal.
3. **Bajar la clave.** Configuración del proyecto > Cuentas de servicio > Generar nueva clave privada. Guardala fuera de esta carpeta.
4. **Crear los accesos:**
   ```bash
   npm install
   node --experimental-require-module scripts/configurar-accesos.mjs --clave C:\ruta\clave.json --admin correo@solmar.com.ar
   ```
   Crea las 11 sucursales y la cuenta de RRHH, y deja los códigos en `codigos-sucursales.txt`.
5. **Probar las reglas** (necesita Java 21 o superior):
   ```bash
   npx firebase-tools emulators:exec --only firestore "npm run test:reglas"
   ```
6. **Publicar el sitio:** subí los cambios a `main` y Netlify lo publica.
7. **Activar las reglas**, apenas esté publicado el sitio:
   ```bash
   npx firebase-tools login
   npx firebase-tools deploy --only firestore
   ```
   Hasta este paso, la base sigue abierta. Después, la versión anterior deja de funcionar.
8. **Borrar la clave** del equipo y de Cuentas de servicio, y borrar `codigos-sucursales.txt` después de guardar los códigos.

## Tareas habituales

| Tarea | Comando |
| --- | --- |
| Trabajar en tu PC (usa los datos reales) | `npm run dev` |
| Vista previa con datos de ejemplo | `npm run demo` y abrir `dist-demo/index.html` |
| Cambiar el código de una sucursal | `node --experimental-require-module scripts/configurar-accesos.mjs --clave clave.json --rotar solmar-alem` |
| Revisar tipos | `npm run lint` |

Al cambiar un código, los dispositivos de esa sucursal tienen que volver a ingresar en el plazo de una hora.

## Límites conocidos

- Los avisos aparecen solo mientras el portal está abierto. Para que lleguen con el portal cerrado hace falta un servidor que los envíe.
- Los archivos pueden pesar hasta 10 MB. Se guardan en Firestore, que en el plan gratuito tiene 1 GB en total.
