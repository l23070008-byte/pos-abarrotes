# Arquitectura de Inventra POS

## Estado actual

Inventra POS es una aplicación de escritorio construida con:

- **Tauri** para el contenedor nativo
- **Rust** para backend local, seguridad y acceso a SQLite
- **React + TypeScript** para frontend
- **CSS normal** para la capa visual
- **SQLite** como almacenamiento local principal

La arquitectura actual ya no está en fase de rescate. La base del sistema quedó estable y modular.

---

## Estructura general

### Frontend

El frontend está dividido por responsabilidad:

- `src/App.tsx`
  - orquestador ligero
  - solo decide entre:
    - loader
    - login
    - shell autenticado

- `src/main.tsx`
  - monta `App`
  - envuelve con `AppErrorBoundary`

- `src/features/auth/`
  - login
  - bootstrap de sesión
  - consumo de auth backend

- `src/components/layout/`
  - shell autenticado
  - navegación entre experiencias

- `src/features/pos/`
  - módulo de Punto de Venta
  - buscador inteligente
  - carrito
  - resumen de cobro

- `src/features/inventory/`
  - base inicial de inventario administrativo

- `src/types/`
  - contratos TypeScript compartidos

- `src/data/`
  - branding y estructuras locales auxiliares

---

## Backend Tauri

El backend en Rust concentra:

- autenticación
- manejo de sesión
- permisos
- acceso a SQLite
- comandos Tauri expuestos al frontend

Archivos principales:

- `src-tauri/src/main.rs`
- `src-tauri/src/lib.rs`
- `src-tauri/src/auth.rs`
- `src-tauri/src/db.rs`
- `src-tauri/src/models.rs`
- `src-tauri/src/pos.rs`
- `src-tauri/src/state.rs`

---

## Estado de App.tsx

`App.tsx` ya quedó correctamente reducido a un rol de orquestación.

No concentra:
- lógica masiva de negocio
- lógica del POS
- lógica de inventario
- lógica visual pesada

Esto se considera una decisión cerrada del proyecto y **no debe revertirse**.

---

## Manejo de sesión

La sesión ya opera con una base estable:

- login funcional
- sesión activa consultable
- logout funcional
- roles activos:
  - `admin`
  - `cashier`

Comportamiento actual:

- `admin` puede entrar a:
  - Administración
  - Punto de Venta

- `cashier` entra directo a:
  - Punto de Venta

---

## Branding y capa visual

La identidad visual actual quedó definida así:

### Marca dominante
- **Inventra POS**

### Cliente activo secundario
- **La Morenita del Tepeyac**

### Regla visual
- fondo blanco / gris claro dominante
- azul marino y verde profundo como identidad principal del sistema
- dorado / verde oliva del cliente solo como acento secundario

Esto evita:
- interfaz recargada
- mezcla incorrecta entre software y tienda
- apariencia tipo ERP viejo

---

## Arquitectura actual del POS

El módulo de Punto de Venta vive en:

- `src/features/pos/PuntoVentaView.tsx`
- `src/features/pos/usePosSale.ts`
- `src/features/pos/pos.utils.ts`
- `src/features/pos/pos.css`
- `src/features/pos/posApi.ts`
- `src/types/pos.ts`

### Regla funcional del POS
El POS ya no depende de atajos de teclado.

La interacción base es:

- un solo buscador inteligente
- clics visibles
- cantidades claras
- captura manual de kg para productos por peso

### Flujo del buscador
Acepta:

- nombre
- clave interna
- código de barras

Responde así:

- coincidencia exacta única:
  - si es pieza, agrega directo
  - si es peso, abre captura manual de kg

- varias coincidencias:
  - muestra lista simple

- sin coincidencias:
  - muestra mensaje claro

### Reglas del carrito
- mismo producto suma cantidad
- no duplica líneas
- cantidades modificables con:
  - botón `+`
  - botón `-`
  - campo numérico

### Resumen de venta
Incluye:

- subtotal
- total
- efectivo recibido
- cambio
- última venta

---

## Origen actual del catálogo POS

### Antes
El POS operaba con catálogo local/mock para cerrar frontend.

### Ahora
El catálogo ya cambió de origen a:

- **SQLite local**
- mediante **comando Tauri**
- consumido desde `posApi.ts`

Comando backend actual:
- `pos_get_active_products`

Contrato devuelto al frontend:
- `PosProduct`

Campos clave del catálogo:
- `name`
- `internal_code`
- `barcode`
- `sale_type`
- `display_unit`
- `price`
- `stock`
- `is_active`

---

## Base SQLite

La base real de la app se guarda en la carpeta local del usuario:

`C:\Users\marvi\AppData\Local\com.pos.abarrotes\inventra_pos.db`

Esto es correcto para una app de escritorio y **no** debe confundirse con la carpeta del proyecto fuente.

### Razón
La base no vive en `C:\proyectos\...` porque:

- el código fuente y los datos reales deben ir separados
- la app debe poder ejecutarse independientemente de la carpeta del proyecto
- cada usuario debe tener su propio almacenamiento local

---

## Tabla products

La tabla `products` ya existe en SQLite y fue poblada con productos de prueba reales.

Campos relevantes:

- `id`
- `name`
- `internal_code`
- `barcode`
- `sale_type`
- `display_unit`
- `price`
- `stock`
- `is_active`
- `created_at`
- `updated_at`

Productos de prueba cargados:

- Coca-Cola 600 ml
- Tomate saladet
- Cebolla blanca
- Pan Bimbo Blanco Mediano
- Refresco Sangría 2 L

---

## Estado técnico real actual

### Estable
- arranque general
- login
- sesión
- roles
- shell autenticado
- branding
- SQLite conectada
- catálogo real de productos almacenado en SQLite
- comando backend para catálogo POS

### En cierre / validación inmediata
- validación final del POS leyendo esos productos desde frontend
- prueba funcional completa de:
  - `COCA600`
  - `TOMKG`
  - `SANGRIA2L`

### Pendiente posterior
- persistencia real de ventas
- detalle de venta
- descuento real de stock
- inventario operativo conectado a movimientos reales

---

## Regla de mantenimiento

No conviene volver a crecer `App.tsx` de forma desordenada.

Toda lógica nueva debe entrar en módulos dedicados:
- auth
- pos
- inventory
- cash
- admin

La siguiente fase correcta del proyecto no es rediseño visual, sino **circuito real de operación comercial**.