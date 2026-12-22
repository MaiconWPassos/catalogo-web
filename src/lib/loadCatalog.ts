import type { CacheSource, Product } from "./api";
import { serverFetch } from "./serverFetch";

export async function loadCatalog() {
  const publicApi = process.env.PUBLIC_API_URL || "http://localhost:3000";
  const serverApi = (process.env.API_URL || publicApi).replace(/\/$/, "");
  let initialProducts: Product[] = [];
  let initialCache: CacheSource | null = null;
  let loadError: string | null = null;

  try {
    const response = await serverFetch(`${serverApi}/products`);
    const cache = response.headers.get("X-Cache");
    const payload: unknown = await response.json().catch(() => null);
    if (!response.ok || !Array.isArray(payload)) {
      loadError = "Não foi possível carregar os produtos. Atualize a página.";
    } else {
      initialProducts = payload as Product[];
      initialCache = cache === "cache" || cache === "database" ? cache : null;
    }
  } catch {
    loadError = "A API não respondeu. Confira se ela está no ar e atualize a página.";
  }

  return {
    publicApi,
    initialProducts,
    initialCache,
    loadError,
    loadedAt: Date.now(),
  };
}
