// src/features/inventory/InventarioView.tsx
// Vista principal del módulo de Inventario.
// Incluye resumen KPI, filtros de estado, catálogo completo, movimientos con motivo y kardex.

import type {
  InventoryProduct,
  InventorySaleTypeFilter,
  InventoryStatusFilter,
} from "../../types/inventory";
import {
  formatCurrency,
  formatDateTime,
  formatMovementQuantity,
  formatStock,
  getInventoryStatus,
  getInventoryStatusLabel,
  getMovementTypeLabel,
  getSaleTypeLabel,
  roundValue,
} from "./inventory.utils";
import { useInventoryModule } from "./useInventoryModule";
import "./inventory.css";

interface InventarioViewProps {
  sessionId?: string;
}

const STATUS_FILTER_OPTIONS: { value: InventoryStatusFilter; label: string }[] = [
  { value: "all", label: "Todos" },
  { value: "low_stock", label: "Stock bajo" },
  { value: "out_of_stock", label: "Agotados" },
  { value: "active", label: "Activos" },
  { value: "inactive", label: "Inactivos" },
];

const SALE_TYPE_OPTIONS: { value: InventorySaleTypeFilter; label: string }[] = [
  { value: "all", label: "Todos los tipos" },
  { value: "piece", label: "Por pieza" },
  { value: "weight", label: "Por kg" },
];

function buildPreviewStock(
  product: InventoryProduct,
  mode: "entry" | "output" | "adjust",
  rawDraft: string,
): number | null {
  const value = Number(rawDraft);
  if (!Number.isFinite(value) || value < 0) return null;

  let next = product.stock;
  if (mode === "entry") {
    if (value <= 0) return null;
    next = product.stock + value;
  } else if (mode === "output") {
    if (value <= 0 || value > product.stock) return null;
    next = product.stock - value;
  } else {
    next = value;
  }

  return product.saleType === "weight" ? roundValue(next, 3) : Math.round(next);
}

export function InventarioView({ sessionId = "" }: InventarioViewProps) {
  const inventory = useInventoryModule(sessionId);

  const previewStock =
    inventory.selectedProduct &&
    (inventory.actionMode === "entry" ||
      inventory.actionMode === "output" ||
      inventory.actionMode === "adjust")
      ? buildPreviewStock(
          inventory.selectedProduct,
          inventory.actionMode,
          inventory.movementDraft,
        )
      : null;

  const alertCount =
    inventory.summary.lowStockCount + inventory.summary.outOfStockCount;

  return (
    <div className="inventory-view">
      <div className="inventory-main">
        <section className="inventory-kpi-grid" aria-label="Resumen de inventario">
          <article className="inventory-kpi-card">
            <span>Productos activos</span>
            <strong>
              {inventory.summary.activeCount} / {inventory.summary.totalCount}
            </strong>
            <small>Catálogo registrado</small>
          </article>

          <article className="inventory-kpi-card">
            <span>Valor en inventario</span>
            <strong>{formatCurrency(inventory.summary.totalValue)}</strong>
            <small>Sobre productos activos</small>
          </article>

          <article
            className={`inventory-kpi-card ${alertCount > 0 ? "is-alert" : ""}`}
          >
            <span>Alertas de stock</span>
            <strong>{alertCount}</strong>
            <small>
              {inventory.summary.lowStockCount} bajo ·{" "}
              {inventory.summary.outOfStockCount} agotados
            </small>
          </article>

          <article className="inventory-kpi-card">
            <span>Movimientos</span>
            <strong>{inventory.summary.movementsCount}</strong>
            <small>Entradas, salidas, ajustes y ventas</small>
          </article>
        </section>

        <section className="inventory-card inventory-search-card">
          <div className="inventory-card-header">
            <div>
              <div className="inventory-card-kicker">Control de existencias</div>
              <h3 className="inventory-card-title">Buscador y catálogo</h3>
            </div>

            <div className="inventory-toolbar-actions">
              <button
                type="button"
                className="secondary-button inventory-toolbar-button"
                onClick={() => void inventory.reloadInventory()}
                disabled={inventory.loading}
              >
                {inventory.loading ? "Actualizando..." : "Actualizar"}
              </button>

              <button
                type="button"
                className="secondary-button inventory-toolbar-button"
                onClick={inventory.handleExportCsv}
                disabled={inventory.filteredProducts.length === 0}
              >
                Exportar CSV
              </button>
            </div>
          </div>

          <form
            className="inventory-search-form"
            onSubmit={(event) => {
              event.preventDefault();
              inventory.handleSearchSubmit();
            }}
          >
            <input
              ref={inventory.searchInputRef}
              type="text"
              className="inventory-search-input"
              placeholder="Buscar por nombre, clave interna o código de barras"
              value={inventory.query}
              onChange={(event) => inventory.handleQueryChange(event.target.value)}
            />

            <select
              aria-label="Filtrar por tipo de venta"
              className="inventory-select"
              value={inventory.saleTypeFilter}
              onChange={(event) =>
                inventory.setSaleTypeFilter(
                  event.target.value as InventorySaleTypeFilter,
                )
              }
            >
              {SALE_TYPE_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>

            <button
              type="submit"
              className="primary-button inventory-search-button"
            >
              Buscar
            </button>
          </form>

          <div className="inventory-filter-pills" role="tablist" aria-label="Filtro por estado">
            {STATUS_FILTER_OPTIONS.map((option) => {
              const isActive = inventory.statusFilter === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  className={`inventory-filter-pill ${isActive ? "is-active" : ""}`}
                  onClick={() => inventory.setStatusFilter(option.value)}
                >
                  {option.label}
                </button>
              );
            })}
          </div>

          {inventory.loadError ? (
            <div className="inventory-search-feedback inventory-search-feedback--none">
              {inventory.loadError}
            </div>
          ) : null}

          {!inventory.loadError && inventory.resolution.mode !== "idle" ? (
            <div
              className={`inventory-search-feedback inventory-search-feedback--${inventory.resolution.mode}`}
            >
              {inventory.resolution.message}
            </div>
          ) : null}

          <div className="inventory-list-header">
            <span>
              Mostrando <strong>{inventory.filteredProducts.length}</strong>{" "}
              productos
            </span>
            <span>Haz clic en un producto para administrarlo</span>
          </div>

          <div className="inventory-result-list">
            {inventory.loading ? (
              <div className="inventory-list-empty">Cargando inventario...</div>
            ) : inventory.filteredProducts.length === 0 ? (
              <div className="inventory-list-empty">
                No hay productos que coincidan con el filtro o búsqueda actual.
              </div>
            ) : (
              inventory.filteredProducts.map((product) => {
                const status = getInventoryStatus(product);
                const statusLabel = getInventoryStatusLabel(product);
                const isSelected = inventory.selectedProduct?.id === product.id;

                return (
                  <button
                    key={product.id}
                    type="button"
                    className={`inventory-result-item ${isSelected ? "is-selected" : ""}`}
                    onClick={() => inventory.handleSelectResult(product)}
                  >
                    <div className="inventory-result-item__main">
                      <div className="inventory-result-item__title-row">
                        <strong>{product.name}</strong>
                        <span
                          className={`inventory-status-badge inventory-status-badge--${status}`}
                        >
                          {statusLabel}
                        </span>
                      </div>
                      <span>
                        {product.internalCode} · {product.barcode} ·{" "}
                        {product.category ?? "General"} ·{" "}
                        {formatCurrency(product.price)}
                      </span>
                    </div>

                    <div className="inventory-result-item__meta">
                      <strong>
                        {formatStock(product.stock, product.displayUnit)}
                      </strong>
                      <small>
                        Mín: {formatStock(product.minStock, product.displayUnit)}
                      </small>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </section>
      </div>

      <aside className="inventory-card inventory-detail-card">
        {!inventory.selectedProduct ? (
          <div className="inventory-detail-empty-wrap">
            <div className="inventory-empty-state">
              <div className="inventory-empty-state__title">
                Selecciona un producto
              </div>
              <p>
                Elige cualquier producto del listado o escanéalo arriba para
                editar datos, registrar entradas/salidas, ajustar stock o
                consultar su historial.
              </p>
            </div>

            <div className="inventory-panel-box">
              <div className="inventory-panel-title">
                Últimos movimientos del inventario
              </div>
              {inventory.movements.length === 0 ? (
                <p className="inventory-panel-text">
                  Aún no hay movimientos registrados. Cada entrada, salida,
                  ajuste o venta quedará registrada aquí.
                </p>
              ) : (
                <div className="inventory-history-list">
                  {inventory.movements.slice(0, 6).map((movement) => (
                    <div key={movement.id} className="inventory-history-item">
                      <div className="inventory-history-item__top">
                        <strong>{movement.productName}</strong>
                        <span
                          className={`inventory-move-badge inventory-move-badge--${movement.type}`}
                        >
                          {getMovementTypeLabel(movement.type)}{" "}
                          {formatMovementQuantity(movement)}
                        </span>
                      </div>
                      <div className="inventory-history-item__meta">
                        <span>
                          Stock:{" "}
                          {formatStock(
                            movement.stockBefore,
                            movement.displayUnit,
                          )}{" "}
                          →{" "}
                          {formatStock(
                            movement.stockAfter,
                            movement.displayUnit,
                          )}
                        </span>
                        <span>{formatDateTime(movement.createdAt)}</span>
                      </div>
                      {movement.note ? (
                        <small className="inventory-history-note">
                          {movement.note}
                        </small>
                      ) : null}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="inventory-detail-scroll">
            <div className="inventory-card-header">
              <div>
                <div className="inventory-card-kicker">Producto seleccionado</div>
                <h3 className="inventory-card-title">
                  {inventory.selectedProduct.name}
                </h3>
              </div>

              <span
                className={`inventory-status-badge inventory-status-badge--${getInventoryStatus(
                  inventory.selectedProduct,
                )}`}
              >
                {inventory.selectedStatusLabel}
              </span>
            </div>

            <div className="inventory-detail-grid">
              <div className="inventory-detail-item">
                <span>Clave interna</span>
                <strong>{inventory.selectedProduct.internalCode}</strong>
              </div>

              <div className="inventory-detail-item">
                <span>Código de barras</span>
                <strong>{inventory.selectedProduct.barcode}</strong>
              </div>

              <div className="inventory-detail-item">
                <span>Categoría</span>
                <strong>
                  {inventory.selectedProduct.category ?? "General"}
                </strong>
              </div>

              <div className="inventory-detail-item">
                <span>Tipo de venta</span>
                <strong>
                  {getSaleTypeLabel(inventory.selectedProduct.saleType)}
                </strong>
              </div>

              <div className="inventory-detail-item">
                <span>Precio</span>
                <strong>
                  {formatCurrency(inventory.selectedProduct.price)}
                </strong>
              </div>

              <div className="inventory-detail-item">
                <span>Stock actual</span>
                <strong>
                  {formatStock(
                    inventory.selectedProduct.stock,
                    inventory.selectedProduct.displayUnit,
                  )}
                </strong>
              </div>

              <div className="inventory-detail-item">
                <span>Stock mínimo</span>
                <strong>
                  {formatStock(
                    inventory.selectedProduct.minStock,
                    inventory.selectedProduct.displayUnit,
                  )}
                </strong>
              </div>

              <div className="inventory-detail-item">
                <span>Valor en stock</span>
                <strong>
                  {formatCurrency(
                    inventory.selectedProduct.price *
                      inventory.selectedProduct.stock,
                  )}
                </strong>
              </div>
            </div>

            <div className="inventory-action-row">
              <button
                type="button"
                className={
                  inventory.actionMode === "view"
                    ? "inventory-action-button is-active"
                    : "inventory-action-button"
                }
                onClick={() => inventory.handleSetActionMode("view")}
              >
                Ver
              </button>

              <button
                type="button"
                className={
                  inventory.actionMode === "edit"
                    ? "inventory-action-button is-active"
                    : "inventory-action-button"
                }
                onClick={() => inventory.handleSetActionMode("edit")}
              >
                Editar
              </button>

              <button
                type="button"
                className={
                  inventory.actionMode === "entry"
                    ? "inventory-action-button is-active"
                    : "inventory-action-button"
                }
                onClick={() => inventory.handleSetActionMode("entry")}
              >
                Entrada
              </button>

              <button
                type="button"
                className={
                  inventory.actionMode === "output"
                    ? "inventory-action-button is-active"
                    : "inventory-action-button"
                }
                onClick={() => inventory.handleSetActionMode("output")}
              >
                Salida
              </button>

              <button
                type="button"
                className={
                  inventory.actionMode === "adjust"
                    ? "inventory-action-button is-active"
                    : "inventory-action-button"
                }
                onClick={() => inventory.handleSetActionMode("adjust")}
              >
                Ajuste
              </button>

              <button
                type="button"
                className={
                  inventory.actionMode === "history"
                    ? "inventory-action-button is-active"
                    : "inventory-action-button"
                }
                onClick={() => inventory.handleSetActionMode("history")}
              >
                Historial
              </button>
            </div>

            {inventory.panelError ? (
              <div className="inventory-search-feedback inventory-search-feedback--none">
                {inventory.panelError}
              </div>
            ) : null}

            {inventory.panelMessage ? (
              <div className="inventory-search-feedback inventory-search-feedback--exact">
                {inventory.panelMessage}
              </div>
            ) : null}

            {inventory.actionMode === "view" ? (
              <div className="inventory-panel-box">
                <div className="inventory-panel-title">Resumen operativo</div>
                <p className="inventory-panel-text">
                  {inventory.selectedProduct.stock <= 0
                    ? "Este producto está agotado. Registra una entrada cuando llegue mercancía."
                    : inventory.selectedProduct.stock <=
                        inventory.selectedProduct.minStock
                      ? "Stock por debajo o igual al mínimo configurado. Conviene reabastecer pronto."
                      : "Existencia saludable. Usa las pestañas superiores para editar datos o registrar movimientos."}
                </p>

                <div className="inventory-quick-history">
                  <span>
                    Movimientos de este producto:{" "}
                    <strong>{inventory.selectedProductMovements.length}</strong>
                  </span>
                  {inventory.selectedProductMovements[0] ? (
                    <small>
                      Último:{" "}
                      {getMovementTypeLabel(
                        inventory.selectedProductMovements[0].type,
                      )}{" "}
                      (
                      {formatMovementQuantity(
                        inventory.selectedProductMovements[0],
                      )}
                      ) ·{" "}
                      {formatDateTime(
                        inventory.selectedProductMovements[0].createdAt,
                      )}
                    </small>
                  ) : null}
                </div>
              </div>
            ) : null}

            {inventory.actionMode === "edit" ? (
              <div className="inventory-panel-box">
                <div className="inventory-panel-title">Editar producto</div>

                <div className="inventory-form-grid">
                  <label className="inventory-label">
                    Nombre
                    <input
                      className="inventory-input"
                      type="text"
                      value={inventory.editDraft.name}
                      onChange={(event) =>
                        inventory.setEditDraft((current) => ({
                          ...current,
                          name: event.target.value,
                        }))
                      }
                    />
                  </label>

                  <div className="inventory-form-row">
                    <label className="inventory-label">
                      Clave interna
                      <input
                        className="inventory-input"
                        type="text"
                        value={inventory.editDraft.internalCode}
                        onChange={(event) =>
                          inventory.setEditDraft((current) => ({
                            ...current,
                            internalCode: event.target.value,
                          }))
                        }
                      />
                    </label>

                    <label className="inventory-label">
                      Código de barras
                      <input
                        className="inventory-input"
                        type="text"
                        value={inventory.editDraft.barcode}
                        onChange={(event) =>
                          inventory.setEditDraft((current) => ({
                            ...current,
                            barcode: event.target.value,
                          }))
                        }
                      />
                    </label>
                  </div>

                  <div className="inventory-form-row">
                    <label className="inventory-label">
                      Precio ({inventory.selectedProduct.displayUnit})
                      <input
                        className="inventory-input"
                        type="number"
                        inputMode="decimal"
                        step="0.01"
                        min="0"
                        value={inventory.editDraft.price}
                        onChange={(event) =>
                          inventory.setEditDraft((current) => ({
                            ...current,
                            price: event.target.value,
                          }))
                        }
                      />
                    </label>

                    <label className="inventory-label">
                      Stock mínimo
                      <input
                        className="inventory-input"
                        type="number"
                        inputMode="decimal"
                        step={
                          inventory.selectedProduct.displayUnit === "kg"
                            ? "0.001"
                            : "1"
                        }
                        min="0"
                        value={inventory.editDraft.minStock}
                        onChange={(event) =>
                          inventory.setEditDraft((current) => ({
                            ...current,
                            minStock: event.target.value,
                          }))
                        }
                      />
                    </label>
                  </div>

                  <label className="inventory-label">
                    Categoría
                    <input
                      className="inventory-input"
                      type="text"
                      placeholder="Ejemplo: Bebidas, Abarrotes, Lácteos"
                      value={inventory.editDraft.category}
                      onChange={(event) =>
                        inventory.setEditDraft((current) => ({
                          ...current,
                          category: event.target.value,
                        }))
                      }
                    />
                  </label>
                </div>

                <label className="inventory-check-row">
                  <input
                    type="checkbox"
                    checked={inventory.editDraft.isActive}
                    onChange={(event) =>
                      inventory.setEditDraft((current) => ({
                        ...current,
                        isActive: event.target.checked,
                      }))
                    }
                  />
                  Producto activo en catálogo
                </label>

                <div className="inventory-panel-actions">
                  <button
                    type="button"
                    className="primary-button"
                    disabled={inventory.isSaving}
                    onClick={() => void inventory.handleSaveEdit()}
                  >
                    {inventory.isSaving ? "Guardando..." : "Guardar cambios"}
                  </button>
                </div>
              </div>
            ) : null}

            {inventory.actionMode === "entry" ||
            inventory.actionMode === "output" ||
            inventory.actionMode === "adjust" ? (
              <div className="inventory-panel-box">
                <div className="inventory-panel-title">
                  {inventory.actionMode === "entry"
                    ? "Entrada de inventario"
                    : inventory.actionMode === "output"
                      ? "Salida de inventario"
                      : "Ajuste de inventario"}
                </div>
                <p className="inventory-panel-text">
                  {inventory.actionMode === "entry"
                    ? "Suma mercancía recibida al stock actual."
                    : inventory.actionMode === "output"
                      ? "Descuenta merma, daño o consumo interno del stock."
                      : "Establece la existencia exacta después de un conteo físico."}
                </p>

                <div className="inventory-form-grid">
                  <label className="inventory-label">
                    {inventory.actionMode === "entry"
                      ? `Cantidad a entrar (${inventory.selectedProduct.displayUnit})`
                      : inventory.actionMode === "output"
                        ? `Cantidad a sacar (${inventory.selectedProduct.displayUnit})`
                        : `Nuevo stock (${inventory.selectedProduct.displayUnit})`}
                    <input
                      className="inventory-input"
                      type="number"
                      inputMode="decimal"
                      step={
                        inventory.selectedProduct.displayUnit === "kg"
                          ? "0.001"
                          : "1"
                      }
                      min="0"
                      value={inventory.movementDraft}
                      onChange={(event) =>
                        inventory.setMovementDraft(event.target.value)
                      }
                    />
                  </label>

                  <label className="inventory-label">
                    Motivo o nota (opcional)
                    <input
                      className="inventory-input"
                      type="text"
                      placeholder={
                        inventory.actionMode === "entry"
                          ? "Ej. Compra a proveedor / factura 104"
                          : inventory.actionMode === "output"
                            ? "Ej. Producto caducado o merma"
                            : "Ej. Conteo físico semanal"
                      }
                      value={inventory.movementNote}
                      onChange={(event) =>
                        inventory.setMovementNote(event.target.value)
                      }
                    />
                  </label>
                </div>

                {previewStock !== null ? (
                  <div className="inventory-preview-strip">
                    <span>Stock resultante:</span>
                    <strong>
                      {formatStock(
                        inventory.selectedProduct.stock,
                        inventory.selectedProduct.displayUnit,
                      )}{" "}
                      →{" "}
                      {formatStock(
                        previewStock,
                        inventory.selectedProduct.displayUnit,
                      )}
                    </strong>
                  </div>
                ) : null}

                <div className="inventory-panel-actions">
                  <button
                    type="button"
                    className="primary-button"
                    disabled={inventory.isSaving}
                    onClick={() => {
                      if (inventory.actionMode === "entry") {
                        void inventory.handleApplyEntry();
                      } else if (inventory.actionMode === "output") {
                        void inventory.handleApplyOutput();
                      } else {
                        void inventory.handleApplyAdjust();
                      }
                    }}
                  >
                    {inventory.isSaving
                      ? "Guardando..."
                      : inventory.actionMode === "entry"
                        ? "Aplicar entrada"
                        : inventory.actionMode === "output"
                          ? "Aplicar salida"
                          : "Aplicar ajuste"}
                  </button>
                </div>
              </div>
            ) : null}

            {inventory.actionMode === "history" ? (
              <div className="inventory-panel-box">
                <div className="inventory-panel-title">
                  Historial del producto
                </div>

                {inventory.selectedProductMovements.length === 0 ? (
                  <p className="inventory-panel-text">
                    Todavía no hay movimientos registrados para este producto.
                  </p>
                ) : (
                  <div className="inventory-history-list">
                    {inventory.selectedProductMovements.map((movement) => (
                      <div key={movement.id} className="inventory-history-item">
                        <div className="inventory-history-item__top">
                          <span
                            className={`inventory-move-badge inventory-move-badge--${movement.type}`}
                          >
                            {getMovementTypeLabel(movement.type)}{" "}
                            {formatMovementQuantity(movement)}
                          </span>
                          <small>{formatDateTime(movement.createdAt)}</small>
                        </div>
                        <div className="inventory-history-item__meta">
                          <span>
                            {formatStock(
                              movement.stockBefore,
                              movement.displayUnit,
                            )}{" "}
                            →{" "}
                            {formatStock(
                              movement.stockAfter,
                              movement.displayUnit,
                            )}
                          </span>
                        </div>
                        {movement.note ? (
                          <small className="inventory-history-note">
                            {movement.note}
                          </small>
                        ) : null}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : null}
          </div>
        )}
      </aside>
    </div>
  );
}
