# Bitácora de decisiones recientes

## Entrada 1 — Estabilización del arranque
Se corrigió la etapa de arranque del frontend para eliminar el escenario de pantalla blanca muda. La aplicación quedó montada dentro de `AppErrorBoundary`, con una capa de arranque más segura y con `App.tsx` reducido a orquestación de alto nivel.

## Entrada 2 — Aislamiento de responsabilidades
Se confirmó la decisión de que `App.tsx` ya no debe concentrar lógica de negocio. El archivo quedó limitado a decidir entre loader, login y shell autenticado.

## Entrada 3 — Login y sesión estables
Se consolidó la base de login y sesión:
- login estable;
- sesión estable;
- limpieza de sesión inválida;
- restauración de sesión al arrancar.

Esto permitió salir de la fase de rescate del frontend.

## Entrada 4 — Roles activos y navegación
Se dejó estable la separación por rol:
- `admin` puede usar Administración y Punto de Venta;
- `cashier` entra directo al POS.

## Entrada 5 — Identidad visual oficial
Se cerró la línea visual actual:
- marca principal: Inventra POS;
- cliente activo secundario: La Morenita del Tepeyac;
- base blanca / gris clara;
- azul marino y verde como identidad principal del sistema;
- acentos del cliente solo como personalización secundaria.

## Entrada 6 — Cierre de criterio visual
Se descartó la idea de pintar toda la app con identidad dominante del cliente. Se decidió que Inventra POS debe dominar la identidad del software y que el cliente solo debe aparecer como acento secundario.

## Entrada 7 — Cierre del criterio del POS
Se definió que el POS ya no se construirá sobre atajos de teclado. La regla cerrada es:
- un solo buscador inteligente;
- acciones visibles;
- clics claros;
- lista simple de coincidencias;
- mensajes entendibles.

## Entrada 8 — Búsqueda inteligente del POS
Se consolidó la lógica conceptual del buscador:
- acepta nombre, clave interna y código de barras;
- coincidencia exacta única:
  - pieza → agrega directo;
  - peso → abre captura manual;
- múltiples coincidencias → lista simple;
- sin coincidencias → mensaje corto.

## Entrada 9 — Productos por peso
Se cerró la decisión de MVP:
- sí habrá productos por peso;
- no habrá báscula física;
- la captura será manual;
- el precio guardado será precio por kg.

## Entrada 10 — Estado real del proyecto
Se dejó claro que el sistema ya no está en fase de rescate, pero todavía no debe presentarse como flujo de negocio completamente cerrado mientras no exista:
- persistencia real de ventas;
- catálogo real desde backend;
- inventario real conectado a movimientos y ventas.

## Entrada 11 — Siguiente bloque técnico
Se estableció que el siguiente paso con sentido técnico no es rehacer la base visual ni reestructurar el shell, sino:
1. persistencia real de ventas;
2. catálogo real;
3. inventario real;
4. reportes mínimos.
