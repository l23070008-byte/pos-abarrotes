# Contexto de chat - Inventra POS

## Resumen del avance actual

El proyecto Inventra POS ya salió de la fase de rescate visual y de importaciones rotas.  
La base actual quedó estable a nivel de:

- arranque
- login
- sesión
- shell autenticado
- branding
- estructura modular
- SQLite conectada

La conversación reciente se concentró en cerrar el módulo de Punto de Venta y sustituir el catálogo local por catálogo real desde SQLite mediante Tauri.

---

## Decisiones cerradas del proyecto

### Arquitectura
- `App.tsx` queda como orquestador ligero
- `main.tsx` monta la app con `AppErrorBoundary`
- no se debe volver a convertir `App.tsx` en archivo monstruo
- la lógica del POS vive dentro de `src/features/pos`

### Visual
- Inventra POS domina la identidad
- La Morenita del Tepeyac acompaña como cliente activo
- fondo blanco/gris claro dominante
- azul marino y verde como identidad principal
- dorado/verde oliva del cliente solo como acento

### POS
- no depende de atajos de teclado
- usa un solo buscador inteligente
- acepta nombre, clave interna y código de barras
- coincidencia exacta única:
  - pieza agrega directo
  - peso abre captura manual de kg
- múltiples coincidencias muestran lista simple
- sin coincidencias muestran mensaje claro
- mismo producto suma cantidad y no duplica línea

### Productos por peso
- el MVP sí soporta productos por peso
- no habrá báscula física en esta etapa
- la captura de kg es manual
- el precio guardado del producto es precio por kg

---

## Integración SQLite del catálogo POS

### Antes
El frontend del POS operaba con un catálogo local/mock.

### Ahora
Se construyó una integración nueva basada en:

- comando Tauri:
  - `pos_get_active_products`
- backend Rust
- lectura desde SQLite
- contrato TypeScript `PosProduct`

La tabla usada para el catálogo del POS es:

- `products`

Campos validados:
- `id`
- `name`
- `internal_code`
- `barcode`
- `sale_type`
- `display_unit`
- `price`
- `stock`
- `is_active`

---

## Ubicación real de la base

Se confirmó la ubicación real del archivo SQLite de la app:

`C:\Users\marvi\AppData\Local\com.pos.abarrotes\inventra_pos.db`

Esto no es un error ni un lugar “extraño”.  
Es el comportamiento correcto para una app de escritorio local en Windows.

### Explicación
La base no vive en la carpeta del proyecto fuente porque:

- el código y los datos reales deben ir separados
- la app debe usar almacenamiento local del usuario
- Windows guarda datos internos de aplicaciones dentro de `AppData\Local`

También se identificó la carpeta `EBWebView` como carpeta interna del motor web embebido, no como parte del dominio comercial del sistema.

---

## Estado real de la tabla products

Se localizó la tabla `products` en SQLite y se confirmó que ya está poblada con registros de prueba.

Productos cargados:

1. Coca-Cola 600 ml
   - clave: `COCA600`
   - barcode: `7501055300011`
   - tipo: `piece`

2. Tomate saladet
   - clave: `TOMKG`
   - barcode: `2000000000011`
   - tipo: `weight`

3. Cebolla blanca
   - clave: `CEBKG`
   - barcode: `2000000000028`
   - tipo: `weight`

4. Pan Bimbo Blanco Mediano
   - clave: `BIMPANM`
   - barcode: `7501030412004`
   - tipo: `piece`

5. Refresco Sangría 2 L
   - clave: `SANGRIA2L`
   - barcode: `7501234500001`
   - tipo: `piece`

---

## Incidencia encontrada durante la carga

Durante la inserción manual en SQLite apareció el error:

`UNIQUE constraint failed: products.barcode`

La causa fue un intento de inserción repetida sobre un barcode ya existente.  
Esto no invalidó la estructura del catálogo. La verificación real se hizo revisando la tabla `products` en `Hoja de datos`, donde sí quedaron visibles los registros válidos.

Conclusión:
- la tabla está funcional
- el problema fue de duplicado al repetir inserción
- no de arquitectura ni de conexión SQLite

---

## Estado del POS al cierre de esta fase

### Ya construido
- módulo POS modular
- buscador único
- carrito editable
- resumen de cobro
- soporte pieza / peso
- CSS operativo
- integración de catálogo real a nivel backend/datos

### En validación inmediata
Falta confirmar en la app que el frontend:

- ya lee `products` desde SQLite
- responde con `COCA600`
- abre peso con `TOMKG`
- encuentra `SANGRIA2L`
- ya no depende del catálogo de ejemplo

---

## Siguiente bloque correcto

Después de confirmar lectura real del catálogo, la prioridad ya no es visual.

El siguiente bloque correcto del proyecto es:

1. persistencia de ventas
2. detalle de venta
3. descuento real de stock
4. conexión real del inventario a movimientos

---

## Regla de continuidad

No repetir recomendaciones viejas de rescate.

La conversación ya cerró como correctas estas bases:
- login estable
- shell estable
- branding estable
- POS modular
- SQLite activa
- catálogo `products` cargado

La continuidad del proyecto debe enfocarse en **operación comercial real**, no en rehacer lo ya resuelto.