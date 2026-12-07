import { useEffect, useMemo, useState } from "react";
import type { DisplayUnit, ProductSaleType } from "../../types/pos";
import {
  ProductFormPayload,
  ProductRecord,
  productsApi,
} from "./productsApi";
import "./products.css";

interface ProductosViewProps {
  sessionId: string;
}

interface ProductFormState {
  name: string;
  internalCode: string;
  barcode: string;
  saleType: ProductSaleType;
  displayUnit: DisplayUnit;
  price: string;
  stock: string;
  isActive: boolean;
}

const INITIAL_FORM: ProductFormState = {
  name: "",
  internalCode: "",
  barcode: "",
  saleType: "piece",
  displayUnit: "pz",
  price: "",
  stock: "",
  isActive: true,
};

function formatMoney(value: number): string {
  return new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency: "MXN",
  }).format(value);
}

function formatStock(value: number, saleType: ProductSaleType): string {
  if (saleType === "weight") {
    return `${value.toFixed(3)} kg`;
  }

  return `${Math.round(value)} pz`;
}

function buildPayload(form: ProductFormState): ProductFormPayload {
  return {
    name: form.name.trim(),
    internalCode: form.internalCode.trim().toUpperCase(),
    barcode: form.barcode.trim(),
    saleType: form.saleType,
    displayUnit: form.displayUnit,
    price: Number(form.price || "0"),
    stock: Number(form.stock || "0"),
    isActive: form.isActive,
  };
}

function mapProductToForm(product: ProductRecord): ProductFormState {
  return {
    name: product.name,
    internalCode: product.internalCode,
    barcode: product.barcode,
    saleType: product.saleType,
    displayUnit: product.displayUnit,
    price: String(product.price),
    stock:
      product.saleType === "weight"
        ? product.stock.toFixed(3)
        : String(Math.round(product.stock)),
    isActive: product.isActive,
  };
}

export function ProductosView({ sessionId }: ProductosViewProps) {
  const [products, setProducts] = useState<ProductRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [saveSuccess, setSaveSuccess] = useState("");

  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [isEditing, setIsEditing] = useState(false);

  const [filter, setFilter] = useState("");
  const [form, setForm] = useState<ProductFormState>(INITIAL_FORM);

  const selectedProduct = useMemo(
    () => products.find((product) => product.id === selectedId) ?? null,
    [products, selectedId],
  );

  const filteredProducts = useMemo(() => {
    const term = filter.trim().toLowerCase();

    if (!term) return products;

    return products.filter((product) => {
      return (
        product.name.toLowerCase().includes(term) ||
        product.internalCode.toLowerCase().includes(term) ||
        product.barcode.toLowerCase().includes(term)
      );
    });
  }, [filter, products]);

  const hasProducts = products.length > 0;
  const hasFilteredProducts = filteredProducts.length > 0;
  const showCatalogEmpty = !loading && !loadError && !hasProducts;
  const showSearchEmpty =
    !loading && !loadError && hasProducts && !hasFilteredProducts;
  const showProductsList = !loading && !loadError && hasFilteredProducts;

  const loadProducts = async () => {
    setLoading(true);
    setLoadError("");

    try {
      const data = await productsApi.list(sessionId);
      setProducts(data);
    } catch (error) {
      setLoadError(
        error instanceof Error
          ? error.message
          : "No se pudo cargar la lista de productos.",
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadProducts();
  }, [sessionId]);

  const resetFormToCreate = () => {
    setForm(INITIAL_FORM);
    setSelectedId(null);
    setIsEditing(false);
    setSaveError("");
    setSaveSuccess("");
  };

  const startEdit = (product: ProductRecord) => {
    setSelectedId(product.id);
    setForm(mapProductToForm(product));
    setIsEditing(true);
    setSaveError("");
    setSaveSuccess("");
  };

  const handleFormChange = <K extends keyof ProductFormState>(
    key: K,
    value: ProductFormState[K],
  ) => {
    setForm((current) => {
      const next = { ...current, [key]: value };

      // Reglas simples de UX:
      // - piece usa pz
      // - weight usa kg
      if (key === "saleType") {
        next.displayUnit = value === "weight" ? "kg" : "pz";
      }

      return next;
    });
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaveError("");
    setSaveSuccess("");

    try {
      setSaving(true);

      const payload = buildPayload(form);

      let saved: ProductRecord;

      if (isEditing && selectedId !== null) {
        saved = await productsApi.update(sessionId, selectedId, payload);

        setProducts((current) =>
          current.map((item) => (item.id === saved.id ? saved : item)),
        );

        setSaveSuccess("Producto actualizado correctamente.");
      } else {
        saved = await productsApi.create(sessionId, payload);
        setProducts((current) => [saved, ...current]);
        setSaveSuccess("Producto creado correctamente.");
        setSelectedId(saved.id);
        setIsEditing(true);
      }

      setForm(mapProductToForm(saved));
      setSelectedId(saved.id);
    } catch (error) {
      setSaveError(
        error instanceof Error
          ? error.message
          : "No se pudo guardar el producto.",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (product: ProductRecord) => {
    setSaveError("");
    setSaveSuccess("");

    try {
      setSaving(true);

      const updated = await productsApi.setActive(
        sessionId,
        product.id,
        !product.isActive,
      );

      setProducts((current) =>
        current.map((item) => (item.id === updated.id ? updated : item)),
      );

      if (selectedId === updated.id) {
        setForm(mapProductToForm(updated));
      }

      setSaveSuccess(
        updated.isActive
          ? "Producto activado correctamente."
          : "Producto desactivado correctamente.",
      );
    } catch (error) {
      setSaveError(
        error instanceof Error
          ? error.message
          : "No se pudo cambiar el estado del producto.",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="products-view">
      <section className="products-panel products-list-panel">
        <div className="products-panel__header">
          <div>
            <div className="products-kicker">Catálogo comercial</div>
            <h3 className="products-title">Productos</h3>
            <p className="products-caption">
              Alta, edición y control básico del catálogo real.
            </p>
          </div>

          <button
            type="button"
            className="secondary-button"
            onClick={resetFormToCreate}
          >
            Nuevo producto
          </button>
        </div>

        <div className="products-toolbar">
          <input
            className="products-search-input"
            type="text"
            placeholder="Buscar por nombre, clave o código"
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
          />
        </div>

        {loading ? (
          <div className="products-feedback products-feedback--info">
            Cargando productos...
          </div>
        ) : null}

        {!loading && loadError ? (
          <div className="products-feedback products-feedback--error">
            {loadError}
          </div>
        ) : null}

        {showCatalogEmpty ? (
          <div className="products-empty-state">
            Aún no hay productos registrados en el catálogo. Usa "Nuevo
            producto" para crear el primero.
          </div>
        ) : null}

        {showSearchEmpty ? (
          <div className="products-empty-state">
            No hay productos que coincidan con la búsqueda actual.
          </div>
        ) : null}

        <div className="products-list">
          {showProductsList
            ? filteredProducts.map((product) => (
                <article
                  key={product.id}
                  className={
                    selectedId === product.id
                      ? "product-row is-selected"
                      : "product-row"
                  }
                >
                  <button
                    type="button"
                    className="product-row__main"
                    onClick={() => startEdit(product)}
                  >
                    <div className="product-row__top">
                      <strong>{product.name}</strong>
                      <span
                        className={
                          product.isActive
                            ? "product-status product-status--active"
                            : "product-status product-status--inactive"
                        }
                      >
                        {product.isActive ? "Activo" : "Inactivo"}
                      </span>
                    </div>

                    <div className="product-row__meta">
                      <span>Clave: {product.internalCode}</span>
                      <span>Código: {product.barcode}</span>
                    </div>

                    <div className="product-row__bottom">
                      <span className="product-badge">
                        {product.saleType === "weight"
                          ? "Por peso"
                          : "Por pieza"}
                      </span>
                      <span>{formatMoney(product.price)}</span>
                      <span>{formatStock(product.stock, product.saleType)}</span>
                    </div>
                  </button>

                  <div className="product-row__actions">
                    <button
                      type="button"
                      className="secondary-button"
                      onClick={() => startEdit(product)}
                    >
                      Editar
                    </button>

                    <button
                      type="button"
                      className="secondary-button"
                      onClick={() => void handleToggleActive(product)}
                      disabled={saving}
                    >
                      {product.isActive ? "Desactivar" : "Activar"}
                    </button>
                  </div>
                </article>
              ))
            : null}
        </div>
      </section>

      <section className="products-panel products-form-panel">
        <div className="products-panel__header">
          <div>
            <div className="products-kicker">
              {isEditing ? "Editar producto" : "Alta de producto"}
            </div>
            <h3 className="products-title">
              {isEditing ? "Datos del producto" : "Nuevo producto"}
            </h3>
            <p className="products-caption">
              Captura clara, sin campos basura ni lógica tipo ERP viejo.
            </p>
          </div>
        </div>

        {selectedProduct && isEditing ? (
          <div className="products-selected-summary">
            <span>ID #{selectedProduct.id}</span>
            <strong>{selectedProduct.name}</strong>
          </div>
        ) : null}

        {saveError ? (
          <div className="products-feedback products-feedback--error">
            {saveError}
          </div>
        ) : null}

        {saveSuccess ? (
          <div className="products-feedback products-feedback--success">
            {saveSuccess}
          </div>
        ) : null}

        <form className="products-form" onSubmit={handleSubmit}>
          <div className="products-field-grid">
            <label className="products-field">
              <span>Nombre</span>
              <input
                type="text"
                value={form.name}
                onChange={(event) =>
                  handleFormChange("name", event.target.value)
                }
                placeholder="Ejemplo: Coca-Cola 600 ml"
              />
            </label>

            <label className="products-field">
              <span>Clave interna</span>
              <input
                type="text"
                value={form.internalCode}
                onChange={(event) =>
                  handleFormChange("internalCode", event.target.value)
                }
                placeholder="Ejemplo: COCA600"
              />
            </label>

            <label className="products-field">
              <span>Código de barras</span>
              <input
                type="text"
                value={form.barcode}
                onChange={(event) =>
                  handleFormChange("barcode", event.target.value)
                }
                placeholder="Ejemplo: 7501055300011"
              />
            </label>

            <label className="products-field">
              <span>Tipo de venta</span>
              <select
                value={form.saleType}
                onChange={(event) =>
                  handleFormChange(
                    "saleType",
                    event.target.value as ProductSaleType,
                  )
                }
              >
                <option value="piece">Por pieza</option>
                <option value="weight">Por peso</option>
              </select>
            </label>

            <label className="products-field">
              <span>Unidad</span>
              <select
                value={form.displayUnit}
                onChange={(event) =>
                  handleFormChange(
                    "displayUnit",
                    event.target.value as DisplayUnit,
                  )
                }
              >
                {form.saleType === "weight" ? (
                  <option value="kg">kg</option>
                ) : (
                  <option value="pz">pz</option>
                )}
              </select>
            </label>

            <label className="products-field">
              <span>Estado</span>
              <select
                value={form.isActive ? "1" : "0"}
                onChange={(event) =>
                  handleFormChange("isActive", event.target.value === "1")
                }
              >
                <option value="1">Activo</option>
                <option value="0">Inactivo</option>
              </select>
            </label>

            <label className="products-field">
              <span>Precio</span>
              <input
                type="number"
                inputMode="decimal"
                step="0.01"
                min="0"
                value={form.price}
                onChange={(event) =>
                  handleFormChange("price", event.target.value)
                }
                placeholder="0.00"
              />
            </label>

            <label className="products-field">
              <span>Stock inicial / actual</span>
              <input
                type="number"
                inputMode="decimal"
                step={form.saleType === "weight" ? "0.001" : "1"}
                min="0"
                value={form.stock}
                onChange={(event) =>
                  handleFormChange("stock", event.target.value)
                }
                placeholder={form.saleType === "weight" ? "0.000" : "0"}
              />
            </label>
          </div>

          <div className="products-helper-card">
            <strong>Ayuda rápida</strong>
            <p>
              Productos por pieza usan unidad <b>pz</b>. Productos por peso usan
              unidad <b>kg</b>. El stock también respeta esa lógica.
            </p>
          </div>

          <div className="products-form-actions">
            <button
              type="button"
              className="secondary-button"
              onClick={resetFormToCreate}
              disabled={saving}
            >
              Limpiar
            </button>

            <button type="submit" className="primary-button" disabled={saving}>
              {saving
                ? "Guardando..."
                : isEditing
                  ? "Guardar cambios"
                  : "Crear producto"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
