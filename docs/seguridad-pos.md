# Seguridad POS y lineamientos operativos

## 1. Estado actual de seguridad funcional

Inventra POS ya cuenta con una base de autenticación y sesión estable. En el estado actual del proyecto, los elementos de seguridad ya activos son:

- login funcional;
- sesión controlada;
- roles `admin` y `cashier`;
- separación de experiencia por rol;
- montaje de la app dentro de `AppErrorBoundary` para evitar fallos silenciosos del frontend.

## 2. Roles activos

### 2.1 Admin
El rol `admin` puede:

- acceder a Administración;
- acceder a Punto de Venta;
- cambiar entre ambas experiencias dentro del shell.

### 2.2 Cashier
El rol `cashier`:

- entra directamente al POS;
- debe operar con flujo simplificado y directo.

## 3. Principios actuales de seguridad de interfaz

La seguridad del sistema no depende solo de permisos, sino también de claridad operativa. En el estado actual se considera obligatorio que:

- el POS no dependa de atajos;
- el usuario vea acciones visibles;
- no existan flujos ocultos o ambiguos;
- la interfaz sea entendible para usuario poco técnico;
- el sistema no obligue a memorizar combinaciones de teclado.

## 4. Seguridad aplicada al POS actual

### 4.1 Búsqueda y operación
El POS debe operar con un solo buscador inteligente que acepte:

- nombre;
- clave interna;
- código de barras.

La lógica vigente debe ser:

- coincidencia exacta única:
  - producto por pieza → agrega directo;
  - producto por peso → abre captura manual de kg;
- varias coincidencias:
  - mostrar lista simple;
- sin coincidencias:
  - mostrar mensaje claro.

### 4.2 Productos por peso
En esta fase:

- no existe báscula física;
- la captura es manual;
- el precio base del producto es precio por kg;
- el sistema debe dejar visible esta condición para evitar errores de cobro.

## 5. Riesgos actuales

En el estado real actual, los riesgos principales ya no son de arranque visual sino de integración de negocio:

- POS aún sin persistencia real de ventas;
- catálogo todavía susceptible de estar desacoplado del backend final;
- inventario todavía no completamente sincronizado con ventas reales;
- posibilidad de que la documentación prometa más de lo que ya está cerrado en código si no se actualiza.

## 6. Reglas de endurecimiento vigentes

Para no degradar lo ya estable, se deben respetar estas reglas:

- no volver a inflar `App.tsx`;
- no romper el flujo de login;
- no romper restauración de sesión;
- no romper separación de roles;
- no reemplazar flujos visibles por atajos obligatorios;
- no introducir UX compleja tipo ERP viejo;
- no mezclar lógica visual con lógica de negocio en archivos raíz.

## 7. Próxima fase de seguridad operativa

La siguiente fase real de seguridad debe enfocarse en:

- persistencia confiable de ventas;
- validación de movimientos de inventario;
- control de stock real;
- trazabilidad básica de operaciones;
- validación de permisos por acción administrativa sensible.

## 8. Conclusión

La seguridad actual ya es suficiente para sostener la base del frontend y la operación inicial de roles. El siguiente trabajo de seguridad no es rehacer el shell ni el login, sino endurecer la capa de negocio real: venta, catálogo, inventario y movimientos persistidos.
