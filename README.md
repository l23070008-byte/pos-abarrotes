# Fix de productos por peso — Inventra POS

Reemplaza estos archivos:
- `src/types/pos.ts`
- `src/data/posCatalog.ts`
- `src/features/pos/pos.utils.ts`
- `src/features/pos/usePosSale.ts`
- `src/features/pos/PuntoVentaView.tsx`
- `src/features/pos/pos.css`

## Qué corrige
- Define tipo de venta `piece | weight`
- Para `weight`, el precio guardado es precio por kg
- Coincidencia exacta de producto por peso abre captura manual clara en kg
- Subtotal se calcula como `cantidad * precio por kg`
- Carrito deja claro cuándo el precio es por kg y cuándo es por pieza
- Cantidad editable con `+`, `-` y campo numérico
- Misma línea se acumula si se vuelve a agregar el mismo producto
