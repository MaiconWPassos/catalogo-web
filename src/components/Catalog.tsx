import { useQuery, QueryClientProvider } from "@tanstack/react-query";
import { listProducts, type CacheSource, type Product } from "../lib/api";
import { getQueryClient } from "../lib/queryClient";
import "./app.css";

const money = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

export interface CatalogProps {
  apiUrl: string;
  initialProducts: Product[];
  initialCache: CacheSource | null;
  loadError: string | null;
  loadedAt: number;
}

interface ProductList {
  products: Product[];
  cache: CacheSource | null;
}

export default function Catalog(props: CatalogProps) {
  return (
    <QueryClientProvider client={getQueryClient()}>
      <Screen {...props} />
    </QueryClientProvider>
  );
}

function Screen({ apiUrl, initialProducts, initialCache, loadError, loadedAt }: CatalogProps) {
  const productsQuery = useQuery({
    queryKey: ["products", apiUrl],
    queryFn: async (): Promise<ProductList> => {
      const result = await listProducts(apiUrl);
      return { products: result.data, cache: result.cache };
    },
    initialData: loadError ? undefined : { products: initialProducts, cache: initialCache },
    initialDataUpdatedAt: loadError ? undefined : loadedAt,
  });

  const products = productsQuery.data?.products ?? [];
  const banner = productsQuery.isError
    ? productsQuery.error instanceof Error
      ? productsQuery.error.message
      : "Não foi possível carregar o estoque. Atualize a página."
    : productsQuery.isPending
      ? loadError
      : null;

  return (
    <>
      <header className="bar">
        <a className="brand" href="/">
          Balcão
        </a>
        <div className="bar-side">
          <a className="button" href="/login">
            Entrar
          </a>
        </div>
      </header>

      <div className="shell">
        {banner ? <p className="notice">{banner}</p> : null}

        <main className="layout">
          <section className="panel" aria-label="Produtos">
            <div className="list-head">
              <h1>Estoque</h1>
              <CacheMark source={productsQuery.data?.cache ?? null} />
            </div>
            {productsQuery.isPending ? <SkeletonRows /> : null}
            {!productsQuery.isPending && products.length === 0 ? (
              <p className="muted empty">Nenhum produto cadastrado.</p>
            ) : null}
            <ul>
              {products.map((product) => (
                <li key={product.id}>
                  <div className="row static">
                    <span>
                      {product.name}
                      <small>{product.description || "Sem descrição"}</small>
                    </span>
                    <strong>{money.format(Number(product.price))}</strong>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        </main>
      </div>
    </>
  );
}

function CacheMark({ source }: { source: CacheSource | null }) {
  if (!source) return null;
  return <span className="stamp">{source === "cache" ? "Redis" : "Postgres"}</span>;
}

function SkeletonRows() {
  return (
    <div className="skeleton" aria-hidden="true">
      <span />
      <span />
      <span />
    </div>
  );
}