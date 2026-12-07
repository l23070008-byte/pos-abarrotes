// src/features/inventory/useInventoryModule.ts
// Hook principal del módulo de Inventario.
// Sincroniza catálogo con productsApi, controla filtros, KPIs, alertas, edición y kardex.

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type {
  InventoryActionMode,
  InventoryEditDraft,
  InventoryMovement,
  InventoryMovementType,
  InventoryProduct,
  InventorySaleTypeFilter,
  InventorySearchResolution,
  InventoryStatusFilter,
} from "../../types/inventory";
import {
  exportInventoryToCsv,
  getProductMeta,
  loadInventoryMovements,
  recordInventoryMovement,
  saveProductMeta,
} from "../../utils/inventoryStorage";
import { productsApi, type ProductRecord } from "../products/productsApi";
import {
  getInventoryStatus,
  getInventoryStatusLabel,
  resolveInventorySearch,
  roundValue,
} from "./inventory.utils";

const INITIAL_SEARCH_STATE: InventorySearchResolution = {
  mode: "idle",
  query: "",
  exactProduct: null,
  matches: [],
  message: "Escribe nombre, clave o código para buscar.",
};

const INITIAL_EDIT_DRAFT: InventoryEditDraft = {
  name: "",
  internalCode: "",
  barcode: "",
  price: "",
  minStock: "5",
  category: "General",
  isActive: true,
};

function mapProductRecordToInventory(record: ProductRecord): InventoryProduct {
  const meta = getProductMeta(record.internalCode);

  return {
    id: String(record.id),
    name: record.name,
    internalCode: record.internalCode,
    barcode: record.barcode,
    saleType: record.saleType,
    displayUnit: record.displayUnit,
    price: record.price,
    stock: record.stock,
    minStock: meta.minStock,
    category: meta.category,
    isActive: record.isActive,
    updatedAt: record.updatedAt,
  };
}

export function useInventoryModule(sessionId = "") {
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const [products, setProducts] = useState<InventoryProduct[]>([]);
  const [movements, setMovements] = useState<InventoryMovement[]>(() =>
    loadInventoryMovements(),
  );
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<InventoryStatusFilter>("all");
  const [saleTypeFilter, setSaleTypeFilter] =
    useState<InventorySaleTypeFilter>("all");
  const [resolution, setResolution] =
    useState<InventorySearchResolution>(INITIAL_SEARCH_STATE);

  const [selectedProductId, setSelectedProductId] = useState<string | null>(
    null,
  );
  const [actionMode, setActionMode] = useState<InventoryActionMode>("view");

  const [editDraft, setEditDraft] =
    useState<InventoryEditDraft>(INITIAL_EDIT_DRAFT);
  const [movementDraft, setMovementDraft] = useState("1");
  const [movementNote, setMovementNote] = useState("");
  const [panelMessage, setPanelMessage] = useState("");
  const [panelError, setPanelError] = useState("");

  const selectedProduct = useMemo(
    () => products.find((product) => product.id === selectedProductId) ?? null,
    [products, selectedProductId],
  );

  const focusSearch = useCallback(() => {
    window.requestAnimationFrame(() => {
      searchInputRef.current?.focus();
      searchInputRef.current?.select();
    });
  }, []);

  const refreshSearchResolution = useCallback(
    (nextProducts: InventoryProduct[], nextQuery: string) => {
      if (!nextQuery.trim()) {
        setResolution(INITIAL_SEARCH_STATE);
        return;
      }

      setResolution(resolveInventorySearch(nextProducts, nextQuery));
    },
    [],
  );

  const loadInventory = useCallback(async () => {
    setLoading(true);
    setLoadError("");

    try {
      const records = await productsApi.list(sessionId);
      const mapped = records.map(mapProductRecordToInventory);
      setProducts(mapped);
      setMovements(loadInventoryMovements());
      refreshSearchResolution(mapped, query);
    } catch (error) {
      setLoadError(
        error instanceof Error
          ? error.message
          : "No se pudo cargar el inventario.",
      );
    } finally {
      setLoading(false);
    }
  }, [query, refreshSearchResolution, sessionId]);

  useEffect(() => {
    void loadInventory();
  }, [sessionId]);

  useEffect(() => {
    focusSearch();
  }, [focusSearch]);

  const resetPanelMessages = useCallback(() => {
    setPanelMessage("");
    setPanelError("");
  }, []);

  const handleQueryChange = useCallback(
    (value: string) => {
      setQuery(value);
      resetPanelMessages();

      if (!value.trim()) {
        setResolution(INITIAL_SEARCH_STATE);
      } else {
        setResolution(resolveInventorySearch(products, value));
      }
    },
    [products, resetPanelMessages],
  );

  const populateEditDraft = useCallback((product: InventoryProduct) => {
    setEditDraft({
      name: product.name,
      internalCode: product.internalCode,
      barcode: product.barcode,
      price: String(product.price),
      minStock: String(product.minStock),
      category: product.category ?? "General",
      isActive: product.isActive,
    });
  }, []);

  const selectProduct = useCallback(
    (product: InventoryProduct, nextMode: InventoryActionMode = "view") => {
      setSelectedProductId(product.id);
      setActionMode(nextMode);
      setMovementDraft(product.displayUnit === "kg" ? "0.500" : "1");
      setMovementNote("");
      populateEditDraft(product);
      resetPanelMessages();
    },
    [populateEditDraft, resetPanelMessages],
  );

  const handleSearchSubmit = useCallback(() => {
    const nextResolution = resolveInventorySearch(products, query);
    setResolution(nextResolution);

    if (nextResolution.mode === "exact" && nextResolution.exactProduct) {
      selectProduct(nextResolution.exactProduct, "view");
      return;
    }

    if (nextResolution.mode === "none") {
      focusSearch();
    }
  }, [focusSearch, products, query, selectProduct]);

  const handleSelectResult = useCallback(
    (product: InventoryProduct) => {
      selectProduct(product, "view");
    },
    [selectProduct],
  );

  const handleSetActionMode = useCallback(
    (mode: InventoryActionMode) => {
      if (!selectedProduct) return;

      setActionMode(mode);
      setMovementDraft(
        mode === "adjust"
          ? selectedProduct.displayUnit === "kg"
            ? selectedProduct.stock.toFixed(3)
            : String(Math.round(selectedProduct.stock))
          : selectedProduct.displayUnit === "kg"
            ? "0.500"
            : "1",
      );
      setMovementNote("");
      populateEditDraft(selectedProduct);
      resetPanelMessages();
    },
    [populateEditDraft, resetPanelMessages, selectedProduct],
  );

  const summary = useMemo(() => {
    let activeCount = 0;
    let lowStockCount = 0;
    let outOfStockCount = 0;
    let totalValue = 0;

    for (const product of products) {
      const status = getInventoryStatus(product);
      if (product.isActive) {
        activeCount += 1;
        totalValue += product.price * product.stock;
      }
      if (status === "low_stock") {
        lowStockCount += 1;
      } else if (status === "out_of_stock") {
        outOfStockCount += 1;
      }
    }

    return {
      totalCount: products.length,
      activeCount,
      lowStockCount,
      outOfStockCount,
      totalValue: roundValue(totalValue, 2),
      movementsCount: movements.length,
    };
  }, [movements.length, products]);

  const filteredProducts = useMemo(() => {
    const trimmedQuery = query.trim();
    const matchedIds =
      trimmedQuery && resolution.matches.length > 0
        ? new Set(resolution.matches.map((match) => match.product.id))
        : null;

    return products.filter((product) => {
      if (trimmedQuery) {
        if (resolution.mode === "none") return false;
        if (matchedIds && !matchedIds.has(product.id)) return false;
      }

      if (saleTypeFilter !== "all" && product.saleType !== saleTypeFilter) {
        return false;
      }

      const status = getInventoryStatus(product);
      if (statusFilter === "low_stock" && status !== "low_stock") return false;
      if (statusFilter === "out_of_stock" && status !== "out_of_stock") {
        return false;
      }
      if (statusFilter === "active" && !product.isActive) return false;
      if (statusFilter === "inactive" && product.isActive) return false;

      return true;
    });
  }, [
    products,
    query,
    resolution.matches,
    resolution.mode,
    saleTypeFilter,
    statusFilter,
  ]);

  const selectedProductMovements = useMemo(() => {
    if (!selectedProduct) return [];
    return movements.filter(
      (movement) =>
        movement.productId === selectedProduct.id ||
        movement.internalCode === selectedProduct.internalCode,
    );
  }, [movements, selectedProduct]);

  const handleSaveEdit = useCallback(async () => {
    if (!selectedProduct) return;

    const nextPrice = Number(editDraft.price);
    const nextMinStock = Number(editDraft.minStock);

    if (!editDraft.name.trim()) {
      setPanelError("El nombre no puede quedar vacío.");
      return;
    }

    if (!editDraft.internalCode.trim()) {
      setPanelError("La clave interna no puede quedar vacía.");
      return;
    }

    if (!editDraft.barcode.trim()) {
      setPanelError("El código de barras no puede quedar vacío.");
      return;
    }

    if (!Number.isFinite(nextPrice) || nextPrice < 0) {
      setPanelError("El precio no es válido.");
      return;
    }

    if (!Number.isFinite(nextMinStock) || nextMinStock < 0) {
      setPanelError("El stock mínimo no es válido.");
      return;
    }

    const cleanCode = editDraft.internalCode.trim().toUpperCase();
    const cleanMinStock =
      selectedProduct.saleType === "weight"
        ? roundValue(nextMinStock, 3)
        : Math.round(nextMinStock);
    const cleanCategory = editDraft.category.trim() || "General";

    try {
      setIsSaving(true);
      setPanelError("");
      setPanelMessage("");

      const updated = await productsApi.update(
        sessionId,
        Number(selectedProduct.id),
        {
          name: editDraft.name.trim(),
          internalCode: cleanCode,
          barcode: editDraft.barcode.trim(),
          saleType: selectedProduct.saleType,
          displayUnit: selectedProduct.displayUnit,
          price: roundValue(nextPrice, 2),
          stock: selectedProduct.stock,
          isActive: editDraft.isActive,
        },
      );

      saveProductMeta(updated.internalCode, {
        minStock: cleanMinStock,
        category: cleanCategory,
      });

      const mappedUpdated = mapProductRecordToInventory(updated);
      const nextProducts = products.map((product) =>
        product.id === selectedProduct.id ? mappedUpdated : product,
      );

      setProducts(nextProducts);
      refreshSearchResolution(nextProducts, query);
      populateEditDraft(mappedUpdated);
      setPanelMessage("Producto actualizado y guardado correctamente.");
    } catch (error) {
      setPanelError(
        error instanceof Error
          ? error.message
          : "No se pudo actualizar el producto.",
      );
    } finally {
      setIsSaving(false);
    }
  }, [
    editDraft,
    populateEditDraft,
    products,
    query,
    refreshSearchResolution,
    selectedProduct,
    sessionId,
  ]);

  const applyStockChange = useCallback(
    async (
      type: Exclude<InventoryMovementType, "sale">,
      nextStock: number,
      movementQuantity: number,
      defaultNote: string,
      successMessage: string,
    ) => {
      if (!selectedProduct) return;

      const normalizedStock =
        selectedProduct.saleType === "weight"
          ? roundValue(nextStock, 3)
          : Math.round(nextStock);

      try {
        setIsSaving(true);
        setPanelError("");
        setPanelMessage("");

        const updated = await productsApi.update(
          sessionId,
          Number(selectedProduct.id),
          {
            name: selectedProduct.name,
            internalCode: selectedProduct.internalCode,
            barcode: selectedProduct.barcode,
            saleType: selectedProduct.saleType,
            displayUnit: selectedProduct.displayUnit,
            price: selectedProduct.price,
            stock: normalizedStock,
            isActive: selectedProduct.isActive,
          },
        );

        const movement = recordInventoryMovement({
          productId: String(updated.id),
          productName: updated.name,
          internalCode: updated.internalCode,
          displayUnit: updated.displayUnit,
          type,
          quantity: roundValue(movementQuantity, 3),
          stockBefore: selectedProduct.stock,
          stockAfter: updated.stock,
          note: movementNote.trim() || defaultNote,
        });

        const mappedUpdated = mapProductRecordToInventory(updated);
        const nextProducts = products.map((product) =>
          product.id === selectedProduct.id ? mappedUpdated : product,
        );

        setProducts(nextProducts);
        setMovements((current) => [movement, ...current]);
        refreshSearchResolution(nextProducts, query);
        setMovementNote("");
        setPanelMessage(successMessage);
      } catch (error) {
        setPanelError(
          error instanceof Error
            ? error.message
            : "No se pudo guardar el movimiento de inventario.",
        );
      } finally {
        setIsSaving(false);
      }
    },
    [
      movementNote,
      products,
      query,
      refreshSearchResolution,
      selectedProduct,
      sessionId,
    ],
  );

  const handleApplyEntry = useCallback(async () => {
    if (!selectedProduct) return;

    const quantity = Number(movementDraft);
    if (!Number.isFinite(quantity) || quantity <= 0) {
      setPanelError("La entrada debe ser mayor que 0.");
      return;
    }

    await applyStockChange(
      "entry",
      selectedProduct.stock + quantity,
      quantity,
      "Entrada manual de inventario",
      "Entrada aplicada y registrada en el historial.",
    );
  }, [applyStockChange, movementDraft, selectedProduct]);

  const handleApplyOutput = useCallback(async () => {
    if (!selectedProduct) return;

    const quantity = Number(movementDraft);
    if (!Number.isFinite(quantity) || quantity <= 0) {
      setPanelError("La salida debe ser mayor que 0.");
      return;
    }

    if (quantity > selectedProduct.stock) {
      setPanelError("No puedes sacar más stock del disponible.");
      return;
    }

    await applyStockChange(
      "output",
      selectedProduct.stock - quantity,
      quantity,
      "Salida manual de inventario",
      "Salida aplicada y registrada en el historial.",
    );
  }, [applyStockChange, movementDraft, selectedProduct]);

  const handleApplyAdjust = useCallback(async () => {
    if (!selectedProduct) return;

    const nextStock = Number(movementDraft);
    if (!Number.isFinite(nextStock) || nextStock < 0) {
      setPanelError("El ajuste no es válido.");
      return;
    }

    await applyStockChange(
      "adjust",
      nextStock,
      nextStock,
      "Ajuste físico de inventario",
      "Ajuste aplicado y registrado en el historial.",
    );
  }, [applyStockChange, movementDraft, selectedProduct]);

  const handleExportCsv = useCallback(() => {
    const csvContent = exportInventoryToCsv(filteredProducts);
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const today = new Date().toISOString().slice(0, 10);

    link.href = url;
    link.download = `inventario-inventra-${today}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }, [filteredProducts]);

  const selectedStatusLabel = useMemo(() => {
    if (!selectedProduct) return "";
    return getInventoryStatusLabel(selectedProduct);
  }, [selectedProduct]);

  return {
    searchInputRef,

    loading,
    loadError,
    isSaving,
    reloadInventory: loadInventory,

    query,
    handleQueryChange,
    resolution,
    handleSearchSubmit,
    handleSelectResult,

    statusFilter,
    setStatusFilter,
    saleTypeFilter,
    setSaleTypeFilter,

    summary,
    products,
    filteredProducts,
    selectedProduct,
    selectedStatusLabel,
    movements,
    selectedProductMovements,

    actionMode,
    handleSetActionMode,

    editDraft,
    setEditDraft,

    movementDraft,
    setMovementDraft,
    movementNote,
    setMovementNote,

    panelMessage,
    panelError,

    handleSaveEdit,
    handleApplyEntry,
    handleApplyOutput,
    handleApplyAdjust,
    handleExportCsv,
  };
}
