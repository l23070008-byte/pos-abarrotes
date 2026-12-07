# Despliegue web gratuito (GitHub Pages / InfinityFree)

El proyecto está configurado con rutas relativas (`base: "./"` en `vite.config.ts`) y modo web automático (`browserDemoBackend.ts`) para que cualquier persona con el enlace pueda abrirlo desde su navegador en su laptop.

> **Credenciales de acceso web:**
> - **Usuario:** `admin`
> - **Contraseña:** `Admin123*`
>
> En versión web (fuera de Tauri), los productos, movimientos de inventario y ventas se guardan en el `localStorage` de cada navegador como demostración independiente.

---

## Opción 1: GitHub Pages (recomendada, gratuita y automática)

El repositorio ya incluye el workflow `.github/workflows/deploy-pages.yml`.

1. Crea un repositorio nuevo en GitHub (por ejemplo `pos-abarrotes`).
2. Inicializa Git y sube el proyecto desde la carpeta raíz:
   ```powershell
   git init
   git add .
   git commit -m "Inventario mejorado y build web"
   git branch -M main
   git remote add origin https://github.com/TU-USUARIO/pos-abarrotes.git
   git push -u origin main
   ```
3. En tu repositorio de GitHub entra a **Settings → Pages**.
4. En **Build and deployment → Source**, elige **GitHub Actions**.
5. Ve a la pestaña **Actions** y espera ~1 minuto a que termine el workflow **Publicar Inventra POS en GitHub Pages**.
6. GitHub te dará el enlace público (por ejemplo `https://TU-USUARIO.github.io/pos-abarrotes/`) que cualquiera puede abrir en su laptop.

---

## Opción 2: InfinityFree (subiendo archivos compilados)

1. Genera la carpeta lista para producción web:
   ```powershell
   npm run build:web
   ```
   Esto crea/actualiza la carpeta `dist/` en la raíz del proyecto.
2. Entra a tu cuenta de [InfinityFree](https://www.infinityfree.com/) y crea un sitio gratuito.
3. Abre el **File Manager** (o conéctate por FTP) y entra a la carpeta `htdocs/`.
4. Sube **todo el contenido de adentro de `dist/`** (`index.html`, carpeta `assets/`, imágenes `.png` y `.svg`) directamente dentro de `htdocs/`.
5. Abre el dominio que te asignó InfinityFree (por ejemplo `https://tu-sitio.infinityfreeapp.com/`) desde cualquier laptop.
