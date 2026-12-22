import type { CacheSource, Product, ProductPage } from "./api";
import { serverFetch } from "./serverFetch";

function endpoints() {
  const publicApi = process.env.PUBLIC_API_URL || "http://localhost:3000";
  const serverApi = (process.env.API_URL || publicApi).replace(/\/$/, "");
  return { publicApi, serverApi };
}

function cacheOf(value: string | null): CacheSource | null {
  return value === "cache" || value === "database" ? value : null;
}

export async function loadAdminStock(query: string, page: number) {
  const { publicApi, serverApi } = endpoints();
  const params = new URLSearchParams({ page: String(page), pageSize: "4" });
  if (query.trim()) params.set("q", query.trim());

  let initialPage: ProductPage | null = null;
  let initialCache: CacheSource | null = null;
  let loadError: string | null = null;

  try {
    const response = await serverFetch(`${serverApi}/products?${params.toString()}`);
    const payload: unknown = await response.json().catch(() => null);
    if (!response.ok || !payload || typeof payload !== "object" || !("items" in payload)) {
      loadError = "Não foi possível carregar o estoque. Atualize a página.";
    } else {
      initialPage = payload as ProductPage;
      initialCache = cacheOf(response.headers.get("X-Cache"));
    }
  } catch {
    loadError = "A API não respondeu. Confira se ela está no ar e atualize a página.";
  }

  return {
    publicApi,
    initialPage,
    initialCache,
    loadError,
    loadedAt: Date.now(),
  };
}

export async function loadAdminProduct(id: number) {
  const { publicApi, serverApi } = endpoints();
  let initialProduct: Product | null = null;
  let loadError: string | null = null;

  try {
    const response = await serverFetch(`${serverApi}/products/${id}`);
    const payload: unknown = await response.json().catch(() => null);
    if (!response.ok || !payload || typeof payload !== "object") {
      loadError = "Produto não encontrado. Volte ao estoque e escolha outro.";
    } else {
      initialProduct = payload as Product;
    }
  } catch {
    loadError = "A API não respondeu. Confira se ela está no ar e atualize a página.";
  }

  return { publicApi, initialProduct, loadError };
}
