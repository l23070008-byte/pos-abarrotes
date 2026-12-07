# Tareas de Inventra POS

## Criterio de prioridad actual

Las tareas ya no se ordenan por rescate visual.  
La prioridad real ahora es:

1. operación comercial real
2. persistencia
3. integración de inventario
4. endurecimiento administrativo
5. mejoras visuales menores

---

## Completado

### Base de aplicación
- [x] Reducir `App.tsx` a orquestador ligero
- [x] Montar `App` dentro de `AppErrorBoundary`
- [x] Mantener login estable
- [x] Mantener sesión estable
- [x] Activar roles `admin` y `cashier`
- [x] Permitir que `admin` entre a Administración y POS
- [x] Hacer que `cashier` entre directo al POS

### Base visual
- [x] Consolidar branding dominante de Inventra POS
- [x] Mantener cliente activo como acompañamiento visual
- [x] Cerrar base blanca / gris clara con azul marino y verde
- [x] Evitar rediseño tipo ERP viejo
- [x] Optimizar base visual para 1366x768

### POS frontend
- [x] Crear módulo de POS modular
- [x] Implementar buscador inteligente único
- [x] Soportar búsqueda por nombre
- [x] Soportar búsqueda por clave interna
- [x] Soportar búsqueda por código de barras
- [x] Resolver coincidencia exacta única
- [x] Resolver múltiples coincidencias con lista simple
- [x] Resolver productos por peso con captura manual de kg
- [x] Evitar dependencia de atajos de teclado
- [x] Mantener carrito editable
- [x] Mostrar subtotal, total, efectivo recibido, cambio y última venta

### Backend catálogo POS
- [x] Crear tabla `products` en SQLite
- [x] Exponer comando Tauri para catálogo POS activo
- [x] Mapear catálogo backend al contrato frontend
- [x] Cargar productos reales de prueba en SQLite
- [x] Confirmar ubicación real de la base local en AppData

---

## En cierre inmediato

- [ ] Validar en la app que el POS ya lea productos reales desde SQLite
- [ ] Probar búsqueda exacta por clave: `COCA600`
- [ ] Probar apertura de captura por peso: `TOMKG`
- [ ] Probar lectura de producto no mock: `SANGRIA2L`
- [ ] Confirmar que ya no depende del catálogo local de ejemplo
- [ ] Limpiar mensaje duplicado cuando no hay productos activos

---

## Siguiente bloque de trabajo real

### Ventas reales
- [ ] Crear tabla de ventas
- [ ] Crear tabla de detalle de venta
- [ ] Guardar venta real desde el POS
- [ ] Guardar líneas del carrito en SQLite
- [ ] Generar folio persistido
- [ ] Registrar totales cobrados

### Stock real
- [ ] Descontar stock al cobrar venta
- [ ] Validar stock disponible antes de cerrar venta
- [ ] Actualizar inventario después de cada venta
- [ ] Manejar productos por pieza y por peso en el descuento real

### Inventario operativo
- [ ] Conectar módulo de inventario a SQLite
- [ ] Cargar productos reales en inventario
- [ ] Guardar entradas de inventario
- [ ] Guardar salidas de inventario
- [ ] Guardar ajustes
- [ ] Registrar movimientos de inventario

---

## Bloque administrativo posterior

- [ ] CRUD real de productos
- [ ] Gestión real de usuarios desde interfaz
- [ ] Cambio de contraseña formal desde UI
- [ ] Configuración comercial editable
- [ ] Cierre de caja real
- [ ] Reportes básicos

---

## Mejoras visuales secundarias

Estas tareas ya no son prioridad principal.

- [ ] Ajustar mensajes de estado del POS
- [ ] Afinar densidad del carrito si crece mucho
- [ ] Ajustar mejor feedback visual de error y vacío
- [ ] Revisar coherencia final entre POS e Inventario

---

## Regla de proyecto

No volver a meter:
- lógica de POS en `App.tsx`
- lógica administrativa masiva en archivos globales
- dependencias de atajos obligatorios
- decisiones visuales improvisadas sin impacto operativo