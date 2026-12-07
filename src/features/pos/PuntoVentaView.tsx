import { useEffect, useState } from "react";
import type { CartItem } from "../../types/pos";
import {
  calculateAmount,
  calculateCartItemSubtotal,
  formatCurrency,
  formatQuantity,
  getSaleTypeLabel,
} from "./pos.utils";
import { usePosSale } from "./usePosSale";
import "./pos.css";

interface PuntoVentaViewProps {
  sessionId: string;
}

interface CartQuantityFieldProps {
  item: CartItem;
  onCommit: (productId: string, rawValue: string) => void;
}

function CartQuantityField({ item, onCommit }: CartQuantityFieldProps) {
  const [draft, setDraft] = useState(
    item.saleType === "piece"
      ? String(Math.round(item.quantity))
      : item.quantity.toFixed(3),
  );

  useEffect(() => {
    setDraft(
      item.saleType === "piece"
        ? String(Math.round(item.quantity))
        : item.quantity.toFixed(3),
    );
  }, [item.quantity, item.saleType]);

  const commit = () => {
    onCommit(item.productId, draft);
  };

  return (
    <input
      className="pos-qty-input"
      type="number"
      inputMode="decimal"
      step={item.saleType === "piece" ? "1" : "0.001"}
      min={item.saleType === "piece" ? "1" : "0.001"}
      value={draft}
      onChange={(event) => setDraft(event.target.value)}
      onBlur={commit}
      onKeyDown={(event) => {
        if (event.key === "Enter") {
          event.preventDefault();
          commit();
        }
      }}
      aria-label={`Cantidad de ${item.name}`}
    />
  );
}

export function PuntoVentaView({ sessionId }: PuntoVentaViewProps) {
  const pos = usePosSale(sessionId);

  return (
    <div className="pos-view">
      <div className="pos-main">
        <section className="pos-card pos-search-card">
          <div className="pos-card-header">
            <div>
              <div className="pos-card-kicker">Búsqueda inteligente</div>
              <h3 className="pos-card-title">Buscar y agregar producto</h3>
            </div>

            <div className="pos-card-caption">
              Nombre, clave interna o código de barras
            </div>
          </div>

          <form
            className="pos-search-form"
            onSubmit={(event) => {
              event.preventDefault();
              pos.handleSearchSubmit();
            }}
          >
            <input
              ref={pos.searchInputRef}
              type="text"
              className="pos-search-input"
              placeholder="Ejemplo: Tomate, TOMKG o 2000000000011"
              value={pos.query}
              onChange={(event) => pos.handleQueryChange(event.target.value)}
            />

            <button type="submit" className="primary-button pos-search-button">
              Buscar / agregar
            </button>
          </form>

          <p className="pos-search-help">
            Usa un solo campo. Escribe nombre, clave o código y el sistema te
            responde de forma clara.
          </p>

          {pos.catalogLoading ? (
            <div className="pos-search-feedback pos-search-feedback--list">
              Cargando catálogo real del POS...
            </div>
          ) : null}

          {!pos.catalogLoading && pos.catalogError ? (
            <div className="pos-search-feedback pos-search-feedback--none">
              No pude cargar el catálogo real.{" "}
              <button
                type="button"
                className="pos-inline-link"
                onClick={() => void pos.reloadCatalog()}
              >
                Reintentar
              </button>
            </div>
          ) : null}

          {!pos.catalogLoading && !pos.catalogError && pos.products.length === 0 ? (
            <div className="pos-search-feedback pos-search-feedback--none">
              No hay productos activos cargados en SQLite.
            </div>
          ) : null}

          {pos.activeWeightProduct ? (
            <div className="pos-weight-panel">
              <div className="pos-weight-panel__header">
                <div>
                  <div className="pos-card-kicker">Producto por peso</div>
                  <h4 className="pos-weight-panel__title">
                    {pos.activeWeightProduct.name}
                  </h4>
                </div>

                <div className="pos-weight-panel__price">
                  {formatCurrency(pos.activeWeightProduct.price)} / kg
                </div>
              </div>

              <div className="pos-weight-panel__controls">
                <button
                  type="button"
                  className="pos-step-button"
                  onClick={() => pos.handleAdjustWeightDraft(-0.05)}
                >
                  −
                </button>

                <input
                  type="number"
                  inputMode="decimal"
                  className="pos-weight-input"
                  step="0.001"
                  min="0.001"
                  value={pos.weightDraft}
                  onChange={(event) => pos.setWeightDraft(event.target.value)}
                />

                <button
                  type="button"
                  className="pos-step-button"
                  onClick={() => pos.handleAdjustWeightDraft(0.05)}
                >
                  +
                </button>
              </div>

              <div className="pos-weight-presets">
                <button
                  type="button"
                  className="pos-chip-button"
                  onClick={() => pos.handleWeightPreset(0.25)}
                >
                  0.250 kg
                </button>

                <button
                  type="button"
                  className="pos-chip-button"
                  onClick={() => pos.handleWeightPreset(0.5)}
                >
                  0.500 kg
                </button>

                <button
                  type="button"
                  className="pos-chip-button"
                  onClick={() => pos.handleWeightPreset(1)}
                >
                  1.000 kg
                </button>
              </div>

              {pos.weightErrorMessage ? (
                <div className="pos-search-feedback pos-search-feedback--none">
                  {pos.weightErrorMessage}
                </div>
              ) : null}

              <div className="pos-weight-summary">
                <span>Subtotal estimado</span>
                <strong>
                  {formatCurrency(
                    calculateAmount(
                      Number(pos.weightDraft || "0"),
                      pos.activeWeightProduct.price,
                    ),
                  )}
                </strong>
              </div>

              <div className="pos-weight-actions">
                <button
                  type="button"
                  className="secondary-button"
                  onClick={pos.handleCancelWeightCapture}
                >
                  Cancelar
                </button>

                <button
                  type="button"
                  className="primary-button"
                  onClick={pos.handleConfirmWeightCapture}
                >
                  Agregar al carrito
                </button>
              </div>
            </div>
          ) : null}

          {!pos.activeWeightProduct && pos.resolution.mode !== "idle" ? (
            <div
              className={`pos-search-feedback pos-search-feedback--${pos.resolution.mode}`}
            >
              {pos.resolution.message}
            </div>
          ) : null}

          {!pos.activeWeightProduct && pos.resolution.mode === "list" ? (
            <div className="pos-result-list">
              {pos.resolution.matches.map((match) => (
                <button
                  key={match.product.id}
                  type="button"
                  className="pos-result-item"
                  onClick={() => pos.handleSelectProduct(match.product)}
                >
                  <div className="pos-result-item__main">
                    <strong>{match.product.name}</strong>
                    <span>
                      {match.product.internalCode} · {match.product.barcode}
                    </span>
                    <span>Stock: {match.product.stock}</span>
                  </div>

                  <div className="pos-result-item__meta">
                    <span className="pos-badge">{match.label}</span>
                    <strong>
                      {formatCurrency(match.product.price)}
                      {match.product.saleType === "weight" ? " / kg" : ""}
                    </strong>
                  </div>
                </button>
              ))}
            </div>
          ) : null}
        </section>

        <section className="pos-card pos-cart-card">
          <div className="pos-card-header">
            <div>
              <div className="pos-card-kicker">Venta actual</div>
              <h3 className="pos-card-title">Carrito</h3>
            </div>

            <div className="pos-card-caption">{pos.cart.length} línea(s)</div>
          </div>

          {pos.cart.length === 0 ? (
            <div className="pos-empty-state">
              <div className="pos-empty-state__title">
                Todavía no hay productos en la venta
              </div>
              <p>
                Busca un producto y agrégalo directo desde el mismo flujo de caja.
              </p>
            </div>
          ) : (
            <div className="pos-cart-table">
              <div className="pos-cart-head">
                <span>Producto</span>
                <span>Precio</span>
                <span>Cantidad</span>
                <span>Importe</span>
                <span>Acción</span>
              </div>

              <div className="pos-cart-body">
                {pos.cart.map((item) => (
                  <div key={item.productId} className="pos-cart-row">
                    <div className="pos-cart-cell pos-cart-cell--product">
                      <strong>{item.name}</strong>
                      <span>
                        {item.internalCode} · {item.barcode}
                      </span>
                      <small>{getSaleTypeLabel(item.saleType)}</small>
                    </div>

                    <div className="pos-cart-cell">
                      <strong>
                        {formatCurrency(item.price)}
                        {item.saleType === "weight" ? " / kg" : ""}
                      </strong>
                    </div>

                    <div className="pos-cart-cell">
                      <div className="pos-qty-group">
                        <button
                          type="button"
                          className="pos-qty-button"
                          onClick={() =>
                            pos.handleChangeLineByStep(item.productId, "decrease")
                          }
                        >
                          −
                        </button>

                        <CartQuantityField
                          item={item}
                          onCommit={pos.handleCommitLineQuantity}
                        />

                        <button
                          type="button"
                          className="pos-qty-button"
                          onClick={() =>
                            pos.handleChangeLineByStep(item.productId, "increase")
                          }
                        >
                          +
                        </button>
                      </div>

                      <small className="pos-qty-caption">
                        {formatQuantity(item.quantity, item.saleType)}
                      </small>
                    </div>

                    <div className="pos-cart-cell">
                      <strong>
                        {formatCurrency(calculateCartItemSubtotal(item))}
                      </strong>
                    </div>

                    <div className="pos-cart-cell">
                      <button
                        type="button"
                        className="pos-remove-button"
                        onClick={() => pos.handleRemoveLine(item.productId)}
                      >
                        Quitar
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>

      <aside className="pos-card pos-summary-card">
        <div className="pos-card-header">
          <div>
            <div className="pos-card-kicker">Cobro</div>
            <h3 className="pos-card-title">Resumen de venta</h3>
          </div>
        </div>

        <div className="pos-summary-stats">
          <div className="pos-summary-stat">
            <span>Líneas</span>
            <strong>{pos.cart.length}</strong>
          </div>

          <div className="pos-summary-stat">
            <span>Total</span>
            <strong>{formatCurrency(pos.total)}</strong>
          </div>
        </div>

        <div className="pos-summary-money">
          <div className="pos-summary-money__row">
            <span>Subtotal</span>
            <strong>{formatCurrency(pos.subtotal)}</strong>
          </div>

          <div className="pos-summary-money__row pos-summary-money__row--total">
            <span>Total a cobrar</span>
            <strong>{formatCurrency(pos.total)}</strong>
          </div>
        </div>

        <div className="pos-payment-box">
          <label className="login-label" htmlFor="paidAmount">
            Efectivo recibido
          </label>

          <input
            id="paidAmount"
            type="number"
            inputMode="decimal"
            step="0.01"
            min="0"
            className="pos-payment-input"
            placeholder="0.00"
            value={pos.paidAmount}
            onChange={(event) => pos.setPaidAmount(event.target.value)}
          />

          <div className="pos-summary-money__row">
            <span>Cambio</span>
            <strong>{formatCurrency(pos.change)}</strong>
          </div>

          <p className="pos-payment-hint">
            El cambio se calcula cuando el efectivo recibido cubre la venta.
          </p>
        </div>

        {pos.saleErrorMessage ? (
          <div className="pos-search-feedback pos-search-feedback--none">
            {pos.saleErrorMessage}
          </div>
        ) : null}

        <div className="pos-summary-actions">
          <button
            type="button"
            className="secondary-button"
            onClick={pos.handleClearCart}
            disabled={pos.cart.length === 0 || pos.isSavingSale}
          >
            Vaciar carrito
          </button>

          <button
            type="button"
            className="primary-button"
            onClick={() => void pos.handleFinishSale()}
            disabled={!pos.canFinalizeSale}
          >
            {pos.isSavingSale ? "Guardando venta..." : "Cobrar venta"}
          </button>
        </div>

        {pos.lastSaleSummary ? (
          <div className="pos-last-sale">
            <div className="pos-card-kicker">Última venta</div>
            <div className="pos-last-sale__folio">{pos.lastSaleSummary.folio}</div>

            <div className="pos-last-sale__grid">
              <div>
                <span>Total</span>
                <strong>{formatCurrency(pos.lastSaleSummary.total)}</strong>
              </div>
              <div>
                <span>Pagó</span>
                <strong>{formatCurrency(pos.lastSaleSummary.paid)}</strong>
              </div>
              <div>
                <span>Cambio</span>
                <strong>{formatCurrency(pos.lastSaleSummary.change)}</strong>
              </div>
              <div>
                <span>Líneas</span>
                <strong>{pos.lastSaleSummary.lines}</strong>
              </div>
            </div>
          </div>
        ) : null}
      </aside>
    </div>
  );
}