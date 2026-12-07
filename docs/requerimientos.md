# Requerimientos de Inventra POS

## Objetivo general

Inventra POS es un sistema de escritorio para operación comercial de abarrotes, diseñado para ser:

- claro
- usable
- modular
- local
- ampliable

La meta actual no es una maqueta, sino una base operativa seria para crecer hacia ventas reales, inventario real y persistencia comercial.

---

## Requerimientos funcionales actuales

## 1. Acceso y sesión

El sistema debe permitir:

- iniciar sesión con usuario y contraseña
- consultar sesión activa
- cerrar sesión
- manejar roles activos

### Roles actuales
- `admin`
- `cashier`

### Comportamiento por rol
- `admin` puede entrar a Administración y Punto de Venta
- `cashier` entra directo al Punto de Venta

### Estado actual
**Cumplido**

---

## 2. Orquestación del frontend

El frontend debe mantener una estructura ligera y modular.

### Reglas
- `App.tsx` solo decide entre loader, login o shell autenticado
- no debe volver a concentrar lógica masiva
- módulos funcionales deben vivir fuera de `App.tsx`

### Estado actual
**Cumplido**

---

## 3. Capa visual

La interfaz debe mantenerse:

- limpia
- comercial
- profesional
- clara para usuario poco técnico
- optimizada para 1366x768
- sin Tailwind

### Identidad visual cerrada
- marca principal: **Inventra POS**
- cliente activo secundario: **La Morenita del Tepeyac**
- fondo blanco / gris claro dominante
- azul marino y verde como identidad del sistema
- dorado / verde oliva del cliente solo como acento

### Estado actual
**Cumplido**

---

## 4. Punto de Venta

El módulo de POS debe operar con reglas claras de mostrador.

### Reglas funcionales
- no depende de atajos de teclado
- usa un solo buscador inteligente
- el buscador acepta:
  - nombre
  - clave interna
  - código de barras

### Resolución de búsqueda
- coincidencia exacta única:
  - si es pieza, agrega directo
  - si es peso, abre captura manual de kg
- múltiples coincidencias:
  - muestra lista simple
- sin coincidencias:
  - muestra mensaje claro

### Reglas de venta
- mismo producto suma cantidad
- no duplica líneas
- cantidades editables con:
  - botón `+`
  - botón `-`
  - campo numérico

### Resumen de cobro
- subtotal
- total
- efectivo recibido
- cambio
- última venta

### Estado actual
**Cumplido en frontend**

---

## 5. Productos por peso

El sistema debe soportar productos por peso en MVP.

### Reglas
- tipo de venta:
  - `piece`
  - `weight`
- productos por peso usan captura manual de kg
- no habrá báscula física en esta fase
- el precio guardado es precio por kg
- subtotal = cantidad × precio por kg

### Estado actual
**Cumplido en frontend**

---

## 6. Catálogo real del POS

El POS debe dejar de depender de catálogo local/mock y consumir productos reales activos desde SQLite.

### Fuente actual requerida
- SQLite local
- comando Tauri
- filtrado por productos activos

### Campos requeridos
- nombre
- clave interna
- código de barras
- tipo de venta
- unidad
- precio
- stock
- activo/inactivo

### Estado actual
- backend SQLite listo
- tabla `products` creada
- productos de prueba cargados
- validación final de lectura en frontend en cierre inmediato

### Estado funcional
**En validación final**

---

## 7. Inventario

El sistema debe tener módulo administrativo de inventario alineado conceptualmente con el POS.

### Búsqueda
- nombre
- clave interna
- código de barras

### Acciones requeridas
- ver producto
- editar producto
- entrada
- salida
- ajuste

### Estado actual
**Base inicial construida, pendiente conexión real**

---

## 8. Seguridad

El sistema debe mantener:

- auth local segura
- separación de permisos por rol
- auditoría mínima de eventos relevantes
- sesiones controladas
- protección básica de credenciales

### Estado actual
**Cumplido en base actual**

---

## Requerimientos no funcionales

## 1. Modularidad
El sistema debe crecer por módulos y no por acumulación desordenada en archivos centrales.

### Estado actual
**Cumplido**

## 2. Mantenibilidad
La lógica de negocio debe estar separada por features.

### Estado actual
**Cumplido en base estructural**

## 3. Escalabilidad local
La app debe soportar ampliación posterior hacia:
- ventas persistidas
- detalle de venta
- stock real
- inventario conectado a movimientos
- catálogos comerciales completos

### Estado actual
**Lista para avanzar**

---

## Requerimientos inmediatos siguientes

La siguiente fase real del proyecto debe cubrir:

1. persistencia de ventas
2. detalle de venta
3. descuento real de stock
4. conexión real de inventario a movimientos comerciales

Es decir:
el siguiente bloque ya no es visual, sino operativo.