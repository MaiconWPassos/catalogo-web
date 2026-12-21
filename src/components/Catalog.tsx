import { useEffect, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  ApiError,
  createProduct,
  currentAdmin,
  deleteProduct,
  listProducts,
  logout,
  productHistory,
  updateProduct,
  type CacheSource,
  type Product,
} from "../lib/api";
import { getQueryClient } from "../lib/queryClient";
import { useUiStore } from "../lib/store";
import "./app.css";

const money = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

const when = new Intl.DateTimeFormat("pt-BR", {
  dateStyle: "short",
  timeStyle: "short",
});

export interface CatalogProps {
  mode: "public" | "admin";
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

function Screen({
  mode,
  apiUrl,
  initialProducts,
  initialCache,
  loadError,
  loadedAt,
}: CatalogProps) {
  const queryClient = useQueryClient();
  const token = useUiStore((state) => state.token);
  const hydrated = useUiStore((state) => state.hydrated);
  const selectedId = useUiStore((state) => state.selectedId);
  const draft = useUiStore((state) => state.draft);
  const message = useUiStore((state) => state.message);
  const setDraft = useUiStore((state) => state.setDraft);
  const selectProduct = useUiStore((state) => state.selectProduct);
  const setToken = useUiStore((state) => state.setToken);
  const setMessage = useUiStore((state) => state.setMessage);

  useEffect(() => {
    void useUiStore.persist.rehydrate();
  }, []);

  const productsQuery = useQuery({
    queryKey: ["products", apiUrl],
    queryFn: async (): Promise<ProductList> => {
      const result = await listProducts(apiUrl);
      return { products: result.data, cache: result.cache };
    },
    initialData: loadError ? undefined : { products: initialProducts, cache: initialCache },
    initialDataUpdatedAt: loadError ? undefined : loadedAt,
  });

  const meQuery = useQuery({
    queryKey: ["me", apiUrl, token],
    enabled: mode === "admin" && hydrated && Boolean(token),
    retry: false,
    queryFn: async () => {
      try {
        const result = await currentAdmin(token as string, apiUrl);
        return result.data;
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) setToken(null);
        throw error;
      }
    },
  });

  useEffect(() => {
    if (mode !== "admin" || !hydrated) return;
    if (!token || meQuery.isError) window.location.assign("/login");
  }, [mode, hydrated, token, meQuery.isError]);

  const historyQuery = useQuery({
    queryKey: ["history", apiUrl, selectedId],
    enabled: mode === "admin" && Boolean(token && selectedId && meQuery.data),
    queryFn: async () => (await productHistory(token as string, selectedId as number, apiUrl)).data,
  });

  const save = useMutation({
    mutationFn: async () => {
      const state = useUiStore.getState();
      if (!state.token) throw new Error("Entre para criar ou editar um produto.");
      const price = Number(state.draft.price.replace(",", "."));
      if (!state.draft.name.trim() || !Number.isFinite(price) || price < 0) {
        throw new Error("Informe um nome e um preço válido.");
      }
      const input = {
        name: state.draft.name,
        description: state.draft.description,
        price,
      };
      if (state.selectedId) {
        return updateProduct(state.token, state.selectedId, input, apiUrl);
      }
      return createProduct(state.token, input, apiUrl);
    },
    onMutate: () => setMessage(null),
    onSuccess: async (result) => {
      selectProduct(result.data);
      await queryClient.invalidateQueries({ queryKey: ["products", apiUrl] });
      await queryClient.invalidateQueries({ queryKey: ["history", apiUrl, result.data.id] });
    },
    onError: (error) =>
      setMessage(error instanceof Error ? error.message : "Não foi possível salvar"),
  });

  const remove = useMutation({
    mutationFn: async () => {
      const state = useUiStore.getState();
      if (!state.token || !state.selectedId) throw new Error("Selecione um produto.");
      await deleteProduct(state.token, state.selectedId, apiUrl);
    },
    onMutate: () => setMessage(null),
    onSuccess: async () => {
      selectProduct(null);
      await queryClient.invalidateQueries({ queryKey: ["products", apiUrl] });
    },
    onError: (error) =>
      setMessage(error instanceof Error ? error.message : "Não foi possível remover"),
  });

  const products = productsQuery.data?.products ?? [];
  const selected = products.find((product) => product.id === selectedId) ?? null;
  const admin = meQuery.data ?? null;
  const banner =
    message ??
    (productsQuery.isError
      ? productsQuery.error instanceof Error
        ? productsQuery.error.message
        : "Falha ao carregar"
      : productsQuery.isPending
        ? loadError
        : null);

  function onSave(event: FormEvent) {
    event.preventDefault();
    save.mutate();
  }

  async function onLogout() {
    if (token) await logout(token, apiUrl).catch(() => undefined);
    setToken(null);
    queryClient.removeQueries({ queryKey: ["me"] });
    queryClient.removeQueries({ queryKey: ["history"] });
    window.location.assign("/login");
  }

  if (mode === "admin" && (!hydrated || !admin)) {
    return (
      <main className="login-page">
        <p className="muted">Conferindo a sessão…</p>
      </main>
    );
  }

  return (
    <>
      <header className="bar">
        <a className="brand" href={mode === "admin" ? "/admin" : "/"}>
          Balcão
        </a>
        <div className="bar-side">
          {mode === "admin" && admin ? (
            <div className="session">
              <span>
                {admin.username}
                <small>{admin.login}</small>
              </span>
              <button className="ghost" type="button" onClick={() => void onLogout()}>
                Sair
              </button>
            </div>
          ) : (
            <a className="button" href="/login">
              Entrar
            </a>
          )}
        </div>
      </header>

      <div className="shell">
        {banner ? <p className="notice">{banner}</p> : null}

        <main className={mode === "admin" ? "layout" : "layout single"}>
          <section className="panel" aria-label="Produtos">
            <div className="list-head">
              <h1>Estoque</h1>
              <CacheMark source={productsQuery.data?.cache ?? null} />
            </div>
            {productsQuery.isPending ? <p className="muted">Carregando produtos…</p> : null}
            {!productsQuery.isPending && products.length === 0 ? (
              <p className="muted">Nenhum produto cadastrado.</p>
            ) : null}
            <ul>
              {products.map((product) => (
                <li key={product.id}>
                  {mode === "admin" ? (
                    <button
                      type="button"
                      className={product.id === selectedId ? "row active" : "row"}
                      onClick={() => selectProduct(product)}
                    >
                      <span>{product.name}</span>
                      <strong>{money.format(Number(product.price))}</strong>
                    </button>
                  ) : (
                    <div className="row static">
                      <span>{product.name}</span>
                      <strong>{money.format(Number(product.price))}</strong>
                    </div>
                  )}
                </li>
              ))}
            </ul>
            {mode === "admin" ? (
              <button type="button" className="text" onClick={() => selectProduct(null)}>
                Novo produto
              </button>
            ) : null}
          </section>

          {mode === "admin" ? (
            <section className="panel editor" aria-label="Edição">
              <h2>{selected ? "Editar produto" : "Novo produto"}</h2>
              <form onSubmit={onSave}>
                <label>
                  Nome
                  <input
                    value={draft.name}
                    onChange={(event) => setDraft({ name: event.target.value })}
                  />
                </label>
                <label>
                  Descrição
                  <textarea
                    rows={3}
                    value={draft.description}
                    onChange={(event) => setDraft({ description: event.target.value })}
                  />
                </label>
                <label>
                  Preço
                  <input
                    inputMode="decimal"
                    value={draft.price}
                    onChange={(event) => setDraft({ price: event.target.value })}
                  />
                </label>
                <div className="actions">
                  <button type="submit" className="primary" disabled={save.isPending || !admin}>
                    {selected ? "Salvar edição" : "Cadastrar"}
                  </button>
                  {selected ? (
                    <button
                      type="button"
                      className="danger"
                      disabled={remove.isPending}
                      onClick={() => remove.mutate()}
                    >
                      Remover
                    </button>
                  ) : null}
                </div>
              </form>

              {selected ? (
                <div className="history">
                  <h3>Histórico</h3>
                  {historyQuery.isPending ? <p className="muted">Carregando histórico…</p> : null}
                  {historyQuery.data?.length === 0 ? (
                    <p className="muted">Sem edições ainda.</p>
                  ) : null}
                  <ol>
                    {(historyQuery.data ?? []).map((entry) => (
                      <li key={entry.id}>
                        <strong>{entry.editedBy.username}</strong>
                        <span>{when.format(new Date(entry.createdAt))}</span>
                        <p>
                          {entry.previous.name} · {money.format(Number(entry.previous.price))} →{" "}
                          {entry.next.name} · {money.format(Number(entry.next.price))}
                        </p>
                      </li>
                    ))}
                  </ol>
                </div>
              ) : null}
            </section>
          ) : null}
        </main>
      </div>
    </>
  );
}

function CacheMark({ source }: { source: CacheSource | null }) {
  if (!source) return null;
  return <span className="stamp">{source === "cache" ? "Redis" : "Postgres"}</span>;
}
