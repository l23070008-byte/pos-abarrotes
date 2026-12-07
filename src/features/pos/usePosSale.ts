import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { posApi } from "./posApi";
import type {
  CartItem,
  LastSaleSummary,
  PosProduct,
  SaveSalePayload,
  SearchResolution,
} from "../../types/pos";
import {
  calculateCartItemSubtotal,
  getCartItemStep,
  resolveSearch,
  roundQuantity,
} from "./pos.utils";

const INITIAL_SEARCH_STATE: SearchResolution = {
  mode: "idle",
  query: "",
  exactProduct: null,
  matches: [],
  message: "Escribe nombre, clave o código de barras.",
};

function parseMoneyInput(value: string): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function parseWeightDraft(value: string): number {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return 0;
  return roundQuantity(parsed, 3);
}

export function usePosSale(sessionId: string) {
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const [products, setProducts] = useState<PosProduct[]>([]);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [catalogError, setCatalogError] = useState("");

  const [query, setQuery] = useState("");
  const [resolution, setResolution] =
    useState<SearchResolution>(INITIAL_SEARCH_STATE);

  const [cart, setCart] = useState<CartItem[]>([]);
  const [activeWeightProduct, setActiveWeightProduct] =
    useState<PosProduct | null>(null);
  const [weightDraft, setWeightDraft] = useState("0.250");
  const [weightErrorMessage, setWeightErrorMessage] = useState("");

  const [paidAmount, setPaidAmount] = useState("");
  const [lastSaleSummary, setLastSaleSummary] =
    useState<LastSaleSummary | null>(null);

  const [saleErrorMessage, setSaleErrorMessage] = useState("");
  const [isSavingSale, setIsSavingSale] = useState(false);

  const focusSearch = useCallback(() => {
    window.requestAnimationFrame(() => {
      searchInputRef.current?.focus();
      searchInputRef.current?.select();
    });
  }, []);

  const loadCatalog = useCallback(async () => {
    setCatalogLoading(true);
    setCatalogError("");

    try {
      const data = await posApi.getActiveProducts();
      setProducts(data);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "No se pudo cargar el catálogo real del POS.";
      setProducts([]);
      setCatalogError(message);
    } finally {
      setCatalogLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCatalog();
  }, [loadCatalog]);

  useEffect(() => {
    focusSearch();
  }, [focusSearch]);

  const resetSearchState = useCallback(() => {
    setQuery("");
    setResolution(INITIAL_SEARCH_STATE);
    setActiveWeightProduct(null);
    setWeightDraft("0.250");
    setWeightErrorMessage("");
  }, []);

  const handleQueryChange = useCallback((value: string) => {
    setQuery(value);

    if (!value.trim()) {
      setResolution(INITIAL_SEARCH_STATE);
      setActiveWeightProduct(null);
      setWeightDraft("0.250");
      setWeightErrorMessage("");
    }
  }, []);

  const addToCart = useCallback(
    (product: PosProduct, quantity: number) => {
      const safeQuantity =
        product.saleType === "piece"
          ? Math.max(1, Math.round(quantity))
          : Math.max(0.001, roundQuantity(quantity, 3));

      setCart((previousCart) => {
        const existingIndex = previousCart.findIndex(
          (item) => item.productId === product.id,
        );

        if (existingIndex >= 0) {
          return previousCart.map((item, index) => {
            if (index !== existingIndex) return item;

            return {
              ...item,
              quantity:
                product.saleType === "piece"
                  ? Math.max(1, Math.round(item.quantity + safeQuantity))
                  : roundQuantity(item.quantity + safeQuantity, 3),
            };
          });
        }

        return [
          ...previousCart,
          {
            productId: product.id,
            name: product.name,
            internalCode: product.internalCode,
            barcode: product.barcode,
            saleType: product.saleType,
            displayUnit: product.displayUnit,
            price: product.price,
            quantity: safeQuantity,
          },
        ];
      });

      resetSearchState();
      focusSearch();
    },
    [focusSearch, resetSearchState],
  );

  const openWeightCapture = useCallback(
    (product: PosProduct) => {
      setActiveWeightProduct(product);
      setWeightDraft("0.250");
      setWeightErrorMessage("");
      setResolution({
        mode: "exact",
        query,
        exactProduct: product,
        matches: [],
        message: `Captura los kg para ${product.name}.`,
      });
    },
    [query],
  );

  const applyProductSelection = useCallback(
    (product: PosProduct) => {
      if (product.saleType === "weight") {
        openWeightCapture(product);
        return;
      }

      addToCart(product, 1);
    },
    [addToCart, openWeightCapture],
  );

  const handleSearchSubmit = useCallback(() => {
    if (catalogLoading) {
      setResolution({
        mode: "none",
        query,
        exactProduct: null,
        matches: [],
        message: "El catálogo todavía se está cargando.",
      });
      return;
    }

    if (catalogError) {
      setResolution({
        mode: "none",
        query,
        exactProduct: null,
        matches: [],
        message: "No pude cargar el catálogo real.",
      });
      return;
    }

    if (products.length === 0) {
      setResolution({
        mode: "none",
        query,
        exactProduct: null,
        matches: [],
        message: "No hay productos activos cargados.",
      });
      return;
    }

    const nextResolution = resolveSearch(products, query);
    setResolution(nextResolution);

    if (nextResolution.mode === "exact" && nextResolution.exactProduct) {
      applyProductSelection(nextResolution.exactProduct);
      return;
    }

    if (nextResolution.mode !== "list") {
      setActiveWeightProduct(null);
      setWeightErrorMessage("");
      focusSearch();
    }
  }, [applyProductSelection, catalogError, catalogLoading, focusSearch, products, query]);

  const handleSelectProduct = useCallback(
    (product: PosProduct) => {
      applyProductSelection(product);
    },
    [applyProductSelection],
  );

  const handleCancelWeightCapture = useCallback(() => {
    setActiveWeightProduct(null);
    setWeightDraft("0.250");
    setWeightErrorMessage("");
    focusSearch();
  }, [focusSearch]);

  const handleAdjustWeightDraft = useCallback((delta: number) => {
    setWeightErrorMessage("");
    setWeightDraft((currentDraft) => {
      const currentValue = parseWeightDraft(currentDraft);
      const nextValue = Math.max(0.05, roundQuantity(currentValue + delta, 3));
      return nextValue.toFixed(3);
    });
  }, []);

  const handleWeightPreset = useCallback((value: number) => {
    setWeightErrorMessage("");
    setWeightDraft(value.toFixed(3));
  }, []);

  const handleConfirmWeightCapture = useCallback(() => {
    if (!activeWeightProduct) return;

    const parsedWeight = parseWeightDraft(weightDraft);

    if (parsedWeight <= 0) {
      setWeightErrorMessage("La cantidad en kg debe ser mayor que 0.");
      return;
    }

    addToCart(activeWeightProduct, parsedWeight);
  }, [activeWeightProduct, addToCart, weightDraft]);

  const handleRemoveLine = useCallback(
    (productId: string) => {
      setCart((previousCart) =>
        previousCart.filter((item) => item.productId !== productId),
      );
      focusSearch();
    },
    [focusSearch],
  );

  const handleChangeLineByStep = useCallback(
    (productId: string, direction: "increase" | "decrease") => {
      setCart((previousCart) =>
        previousCart.flatMap((item) => {
          if (item.productId !== productId) {
            return [item];
          }

          const step = getCartItemStep(item);
          const nextQuantity =
            direction === "increase"
              ? roundQuantity(item.quantity + step, 3)
              : roundQuantity(item.quantity - step, 3);

          if (item.saleType === "piece") {
            if (nextQuantity <= 0) return [];
            return [
              {
                ...item,
                quantity: Math.max(1, Math.round(nextQuantity)),
              },
            ];
          }

          if (nextQuantity <= 0) return [];
          return [
            {
              ...item,
              quantity: Math.max(0.001, roundQuantity(nextQuantity, 3)),
            },
          ];
        }),
      );

      focusSearch();
    },
    [focusSearch],
  );

  const handleCommitLineQuantity = useCallback(
    (productId: string, rawValue: string) => {
      setCart((previousCart) =>
        previousCart.flatMap((item) => {
          if (item.productId !== productId) {
            return [item];
          }

          const parsed = Number(rawValue);

          if (!Number.isFinite(parsed)) {
            return [item];
          }

          if (item.saleType === "piece") {
            const nextValue = Math.round(parsed);
            if (nextValue <= 0) return [];
            return [{ ...item, quantity: nextValue }];
          }

          const nextWeight = roundQuantity(parsed, 3);
          if (nextWeight <= 0) return [];
          return [{ ...item, quantity: nextWeight }];
        }),
      );

      focusSearch();
    },
    [focusSearch],
  );

  const subtotal = useMemo(() => {
    return roundQuantity(
      cart.reduce((sum, item) => sum + calculateCartItemSubtotal(item), 0),
      2,
    );
  }, [cart]);

  const total = subtotal;
  const paid = useMemo(() => parseMoneyInput(paidAmount), [paidAmount]);

  const change = useMemo(() => {
    if (paid <= total) return 0;
    return roundQuantity(paid - total, 2);
  }, [paid, total]);

  const canFinalizeSale = cart.length > 0 && paid >= total && !isSavingSale;

  const handleClearCart = useCallback(() => {
    setCart([]);
    setPaidAmount("");
    setSaleErrorMessage("");
    resetSearchState();
    focusSearch();
  }, [focusSearch, resetSearchState]);

  const handleFinishSale = useCallback(async () => {
    setSaleErrorMessage("");

    if (cart.length === 0) {
      setSaleErrorMessage("No se puede cobrar una venta vacía.");
      return;
    }

    if (paid < total) {
      setSaleErrorMessage("El efectivo recibido no cubre el total.");
      return;
    }

    const payload: SaveSalePayload = {
      subtotal,
      total,
      paid,
      change,
      items: cart.map((item) => ({
        productId: item.productId,
        name: item.name,
        internalCode: item.internalCode,
        barcode: item.barcode,
        saleType: item.saleType,
        displayUnit: item.displayUnit,
        price: item.price,
        quantity: item.quantity,
      })),
    };

    try {
      setIsSavingSale(true);

      const response = await posApi.createSale(sessionId, payload);

      setLastSaleSummary({
        saleId: response.saleId,
        folio: response.folio,
        total: response.total,
        paid: response.paid,
        change: response.change,
        lines: response.itemsCount,
        createdAt: response.createdAt,
      });

      setCart([]);
      setPaidAmount("");
      resetSearchState();
      focusSearch();
    } catch (error) {
      setSaleErrorMessage(
        error instanceof Error
          ? error.message
          : "No se pudo guardar la venta real.",
      );
    } finally {
      setIsSavingSale(false);
    }
  }, [cart, change, focusSearch, paid, resetSearchState, sessionId, subtotal, total]);

  return {
    searchInputRef,

    products,
    catalogLoading,
    catalogError,
    reloadCatalog: loadCatalog,

    query,
    handleQueryChange,
    resolution,
    handleSearchSubmit,
    handleSelectProduct,

    activeWeightProduct,
    weightDraft,
    setWeightDraft,
    weightErrorMessage,
    handleAdjustWeightDraft,
    handleWeightPreset,
    handleCancelWeightCapture,
    handleConfirmWeightCapture,

    cart,
    handleRemoveLine,
    handleChangeLineByStep,
    handleCommitLineQuantity,

    paidAmount,
    setPaidAmount,
    subtotal,
    total,
    change,
    canFinalizeSale,
    handleClearCart,
    handleFinishSale,

    isSavingSale,
    saleErrorMessage,

    lastSaleSummary,
  };
}