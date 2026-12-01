# Publicar la app en las tiendas

La app es el mismo sitio "empaquetado": cada mejora que se sube al sitio aparece sola en la app, sin publicar versiones nuevas (salvo cambios del envoltorio).

## Google Play (recomendado primero)

**Costo:** pago único de US$25 por la cuenta de desarrollador.

1. **Cuenta**: play.google.com/console → crear cuenta de desarrollador *personal* → pagar y verificar identidad (DNI y, a veces, un comprobante de domicilio). Tarda de horas a unos días.
2. **Paquete de la app** (sin instalar nada): entrar a **pwabuilder.com**, poner `https://futbol-de1era.vercel.app` → **Package for stores** → **Android**.
   - Package ID: por ejemplo `com.futboldeprimera.app` (no se puede cambiar después).
   - Descarga un .zip con el archivo **.aab** (lo que se sube a Play) y una **clave de firma** (keystore + contraseñas). **Guardá la clave en un lugar seguro**: sin ella no se puede actualizar la app.
3. **Ficha de la tienda** (Play Console → la app → Presencia en la tienda):
   - Nombre: *Fútbol de Primera* · Descripción corta (80 caracteres) y larga.
   - Ícono 512×512: `public/icons/icon-512-v2.png` · Portada 1024×500 y capturas: las que generamos (carpeta de capturas).
4. **Formularios obligatorios**:
   - **Política de privacidad**: `https://futbol-de1era.vercel.app/privacidad`
   - **Eliminación de cuenta**: `https://futbol-de1era.vercel.app/perfil` (botón "Borrar mi cuenta") y la misma política.
   - **Seguridad de los datos**: se recopilan, opcionalmente, nombre, correo y foto (inicio de sesión con Google), actividad en la app (métricas anónimas) e identificadores de dispositivo (notificaciones). Nada se vende. Se puede pedir borrado.
   - **Clasificación de contenido** (cuestionario): juego de preguntas de fútbol, sin violencia → apto para todo público.
   - **Público objetivo**: 13 años o más (si se marca "niños", aplican reglas más estrictas para anuncios).
   - **Anuncios**: "Sí, contiene anuncios" cuando AdSense esté activo.
5. **Prueba cerrada obligatoria** (cuentas personales nuevas): subir el .aab a **Prueba cerrada**, sumar **al menos 12 personas** (con su correo de Gmail) que la instalen y la mantengan **14 días seguidos**. Después se pide el acceso a **Producción**.
6. **Pantalla completa (sin barra del navegador)**: en Play Console → **Prueba y publicación → Integridad de la app**, copiar la **huella SHA-256 del certificado de firma de la app**. En Vercel agregar:
   - `ANDROID_PACKAGE` = el Package ID (ej. `com.futboldeprimera.app`)
   - `ANDROID_SHA256` = esa huella (si hay dos, separadas por coma)
   - **Redeploy**. El sitio publica solo `/.well-known/assetlinks.json`.
7. **Revisión**: suele tardar de 1 a 7 días.

## App Store (Apple)

**Costo:** US$99 por año (Apple Developer Program).

Más exigente que Google:

- **Hace falta una Mac con Xcode** para compilar y subir (o un servicio de compilación en la nube con Mac).
- **Mínima funcionalidad (regla 4.2)**: Apple rechaza apps que son "solo un sitio web". Hay que empaquetarla con Capacitor y sumar funciones nativas: notificaciones nativas, compartir nativo, funcionamiento sin conexión.
- **Iniciar sesión con Apple (regla 4.8)**: si la app ofrece entrar con Google, también tiene que ofrecer "Iniciar sesión con Apple". Supabase lo soporta; hay que configurarlo.
- **Pagos (regla 3.1)**: el botón de donación por Mercado Pago no puede estar en la app de iPhone (se oculta en esa versión). La reputación y los sobres no son con plata real, así que están bien.
- **Anuncios**: AdSense no está permitido dentro de apps de iPhone; ahí se usa AdMob (o la app va sin anuncios).
- **Etiqueta de privacidad** en App Store Connect (similar al formulario de Google).
- Revisión: 1 a 3 días, con rechazos frecuentes la primera vez.

**Mientras tanto**, en iPhone se puede instalar desde Safari: Compartir → **Agregar a inicio** (funciona como app, con notificaciones desde iOS 16.4).
