import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { Product } from "./api";

export interface Draft {
  name: string;
  description: string;
  price: string;
}

export const emptyDraft: Draft = { name: "", description: "", price: "" };

export function draftFromProduct(product: Product): Draft {
  return {
    name: product.name,
    description: product.description,
    price: String(product.price),
  };
}

interface UiState {
  token: string | null;
  hydrated: boolean;
  selectedId: number | null;
  draft: Draft;
  credentials: { login: string; password: string };
  message: string | null;
  stockQuery: string;
  stockPage: number;
  stockReady: boolean;
  confirmRemove: boolean;
  setCredentials: (patch: Partial<UiState["credentials"]>) => void;
  setDraft: (patch: Partial<Draft>) => void;
  selectProduct: (product: Product | null) => void;
  setToken: (token: string | null) => void;
  setMessage: (message: string | null) => void;
  setHydrated: (hydrated: boolean) => void;
  setStockQuery: (stockQuery: string) => void;
  setStockPage: (stockPage: number) => void;
  setStockReady: (stockReady: boolean) => void;
  setConfirmRemove: (confirmRemove: boolean) => void;
}

export const useUiStore = create<UiState>()(
  persist(
    (set) => ({
      token: null,
      hydrated: false,
      selectedId: null,
      draft: emptyDraft,
      credentials: { login: "admin", password: "" },
      message: null,
      stockQuery: "",
      stockPage: 1,
      stockReady: false,
      confirmRemove: false,
      setCredentials: (patch) =>
        set((state) => ({ credentials: { ...state.credentials, ...patch } })),
      setDraft: (patch) => set((state) => ({ draft: { ...state.draft, ...patch } })),
      selectProduct: (product) =>
        set({
          selectedId: product?.id ?? null,
          draft: product ? draftFromProduct(product) : emptyDraft,
          message: null,
        }),
      setToken: (token) => set({ token }),
      setMessage: (message) => set({ message }),
      setHydrated: (hydrated) => set({ hydrated }),
      setStockQuery: (stockQuery) => set({ stockQuery, stockReady: true }),
      setStockPage: (stockPage) => set({ stockPage, stockReady: true }),
      setStockReady: (stockReady) => set({ stockReady }),
      setConfirmRemove: (confirmRemove) => set({ confirmRemove }),
    }),
    {
      name: "cache-aside-session",
      storage: createJSONStorage(() => sessionStorage),
      partialize: (state) => ({ token: state.token }),
      skipHydration: true,
      onRehydrateStorage: () => (state) => {
        state?.setHydrated(true);
      },
    },
  ),
);
