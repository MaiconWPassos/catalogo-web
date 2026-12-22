import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import AdminFrame from "./AdminFrame";
import { listProductPage, type CacheSource, type ProductPage } from "../lib/api";
import { useUiStore } from "../lib/store";

const money = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

const pageSize = 4;

interface AdminStockProps {
  apiUrl: string;
  initialPage: ProductPage | null;
  initialCache: CacheSource | null;
  initialQuery: string;
  initialPageNumber: number;
  loadError: string | null;
  loadedAt: number;
}

export default function AdminStock(props: AdminStockProps) {
  return (
    <AdminFrame apiUrl={props.apiUrl} current="stock">
      {() => <Stock {...props} />}
    </AdminFrame>
  );
}

function Stock({
  apiUrl,
  initialPage,
  initialCache,
  initialQuery,
  initialPageNumber,
  loadError,
  loadedAt,
}: AdminStockProps) {
  const stockReady = useUiStore((state) => state.stockReady);
  const storedQuery = useUiStore((state) => state.stockQuery);
  const storedPage = useUiStore((state) => state.stockPage);
  const setStockQuery = useUiStore((state) => state.setStockQuery);
  const setStockPage = useUiStore((state) => state.setStockPage);
  const setStockReady = useUiStore((state) => state.setStockReady);
  const query = stockReady ? storedQuery : initialQuery;
  const page = stockReady ? storedPage : initialPageNumber;

  useEffect(() => {
    setStockQuery(initialQuery);
    setStockPage(initialPageNumber);
    setStockReady(true);
  }, [initialQuery, initialPageNumber, setStockQuery, setStockPage, setStockReady]);

  const stock = useQuery({
    queryKey: ["stock", apiUrl, query, page],
    queryFn: async () => {
      const result = await listProductPage({ q: query, page, pageSize }, apiUrl);
      return { page: result.data, cache: result.cache };
    },
    initialData:
      loadError || query !== initialQuery || page !== initialPageNumber || !initialPage
        ? undefined
        : { page: initialPage, cache: initialCache },
    initialDataUpdatedAt: loadedAt,
  });

  const data = stock.data?.page;
  const products = data?.items ?? [];
  const searching = query.trim().length > 0;

  function goTo(nextPage: number) {
    setStockPage(nextPage);
    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());
    if (nextPage > 1) params.set("page", String(nextPage));
    const search = params.toString();
    window.history.replaceState(null, "", search ? `/admin?${search}` : "/admin");
  }

  return (
    <main className="panel">
      <div className="list-head">
        <h1>Estoque</h1>
        {stock.data?.cache ? (
          <span className="stamp">{stock.data.cache === "cache" ? "Redis" : "Postgres"}</span>
        ) : null}
      </div>

      <label className="search">
        Buscar
        <input
          value={query}
          placeholder="Nome ou descrição"
          onChange={(event) => {
            const next = event.target.value;
            setStockQuery(next);
            setStockPage(1);
            const params = new URLSearchParams();
            if (next.trim()) params.set("q", next.trim());
            const search = params.toString();
            window.history.replaceState(null, "", search ? `/admin?${search}` : "/admin");
          }}
        />
      </label>

      {loadError && stock.isPending ? <p className="notice">{loadError}</p> : null}
      {stock.isError ? (
        <p className="notice" role="alert">
          {stock.error instanceof Error ? stock.error.message : "Não foi possível buscar o estoque."}
        </p>
      ) : null}
      {stock.isPending ? (
        <div className="skeleton" aria-hidden="true">
          <span />
          <span />
          <span />
          <span />
        </div>
      ) : null}
      {!stock.isPending && products.length === 0 ? (
        <p className="muted empty">
          {searching
            ? "Nenhum produto encontrado. Limpe a busca ou tente outro termo."
            : "Nenhum produto cadastrado. Use Cadastro para incluir o primeiro."}
        </p>
      ) : null}

      <ul className="stock-list">
        {products.map((product) => (
          <li key={product.id}>
            <a className="row" href={`/admin/produtos/${product.id}`}>
              <span>
                {product.name}
                <small>{product.description || "Sem descrição"}</small>
              </span>
              <strong>{money.format(Number(product.price))}</strong>
            </a>
          </li>
        ))}
      </ul>

      {data && data.totalPages > 1 ? (
        <div className="pager">
          <button className="ghost" type="button" disabled={page <= 1} onClick={() => goTo(page - 1)}>
            Anterior
          </button>
          <span>
            Página {data.page} de {data.totalPages}
          </span>
          <button
            className="ghost"
            type="button"
            disabled={page >= data.totalPages}
            onClick={() => goTo(page + 1)}
          >
            Próxima
          </button>
        </div>
      ) : null}
    </main>
  );
}