import { useEffect, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import AdminFrame from "./AdminFrame";
import {
  createProduct,
  deleteProduct,
  getProduct,
  productHistory,
  updateProduct,
  type Product,
} from "../lib/api";
import { draftFromProduct, emptyDraft, useUiStore } from "../lib/store";

const money = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

const when = new Intl.DateTimeFormat("pt-BR", {
  dateStyle: "short",
  timeStyle: "short",
});

interface AdminProductFormProps {
  apiUrl: string;
  productId: number | null;
  initialProduct: Product | null;
  loadError: string | null;
}

export default function AdminProductForm(props: AdminProductFormProps) {
  return (
    <AdminFrame apiUrl={props.apiUrl} current={props.productId ? "stock" : "create"}>
      {() => <ProductForm {...props} />}
    </AdminFrame>
  );
}

function ProductForm({ apiUrl, productId, initialProduct, loadError }: AdminProductFormProps) {
  const queryClient = useQueryClient();
  const token = useUiStore((state) => state.token);
  const draft = useUiStore((state) => state.draft);
  const message = useUiStore((state) => state.message);
  const confirmRemove = useUiStore((state) => state.confirmRemove);
  const setDraft = useUiStore((state) => state.setDraft);
  const setMessage = useUiStore((state) => state.setMessage);
  const setConfirmRemove = useUiStore((state) => state.setConfirmRemove);

  const productQuery = useQuery({
    queryKey: ["product", apiUrl, productId],
    enabled: productId !== null,
    queryFn: async () => (await getProduct(productId as number, apiUrl)).data,
    initialData: initialProduct ?? undefined,
  });

  const product = productQuery.data ?? null;

  useEffect(() => {
    setMessage(null);
    setConfirmRemove(false);
    setDraft(product ? draftFromProduct(product) : emptyDraft);
  }, [product, productId, setDraft, setMessage, setConfirmRemove]);

  const historyQuery = useQuery({
    queryKey: ["history", apiUrl, productId],
    enabled: Boolean(token && productId),
    queryFn: async () => (await productHistory(token as string, productId as number, apiUrl)).data,
  });

  const save = useMutation({
    mutationFn: async () => {
      if (!token) throw new Error("Entre para salvar o produto.");
      const price = Number(draft.price.replace(",", "."));
      if (!draft.name.trim() || !Number.isFinite(price) || price < 0) {
        throw new Error("Informe um nome e um preço válido.");
      }
      const input = { name: draft.name, description: draft.description, price };
      if (productId) return updateProduct(token, productId, input, apiUrl);
      return createProduct(token, input, apiUrl);
    },
    onMutate: () => setMessage(null),
    onSuccess: async (result) => {
      await queryClient.invalidateQueries({ queryKey: ["stock", apiUrl] });
      await queryClient.invalidateQueries({ queryKey: ["product", apiUrl, result.data.id] });
      await queryClient.invalidateQueries({ queryKey: ["history", apiUrl, result.data.id] });
      window.location.assign(`/admin/produtos/${result.data.id}`);
    },
    onError: (error) =>
      setMessage(error instanceof Error ? error.message : "Não foi possível salvar."),
  });

  const remove = useMutation({
    mutationFn: async () => {
      if (!token || !productId) throw new Error("Produto não encontrado.");
      await deleteProduct(token, productId, apiUrl);
    },
    onSuccess: async () => {
      setConfirmRemove(false);
      await queryClient.invalidateQueries({ queryKey: ["stock", apiUrl] });
      window.location.assign("/admin");
    },
    onError: (error) =>
      setMessage(error instanceof Error ? error.message : "Não foi possível remover."),
  });

  function onSave(event: FormEvent) {
    event.preventDefault();
    save.mutate();
  }

  if (productId && productQuery.isError) {
    return <p className="notice">Produto não encontrado. Volte ao estoque e escolha outro.</p>;
  }

  return (
    <main className="panel editor">
      <h1>{productId ? "Editar produto" : "Cadastro"}</h1>
      {loadError ? <p className="notice">{loadError}</p> : null}
      {message ? (
        <p className="notice" role="alert">
          {message}
        </p>
      ) : null}
      <form onSubmit={onSave}>
        <label>
          Nome
          <input
            value={draft.name}
            required
            onChange={(event) => setDraft({ name: event.target.value })}
          />
        </label>
        <label>
          Descrição
          <textarea
            rows={4}
            value={draft.description}
            onChange={(event) => setDraft({ description: event.target.value })}
          />
        </label>
        <label>
          Preço
          <input
            inputMode="decimal"
            value={draft.price}
            required
            onChange={(event) => setDraft({ price: event.target.value })}
          />
        </label>
        <div className="actions">
          <button className="primary" type="submit" disabled={save.isPending}>
            {save.isPending ? "Salvando…" : productId ? "Salvar edição" : "Cadastrar"}
          </button>
          {productId && !confirmRemove ? (
            <button
              className="danger"
              type="button"
              disabled={remove.isPending}
              onClick={() => setConfirmRemove(true)}
            >
              Remover
            </button>
          ) : null}
          {productId && confirmRemove ? (
            <>
              <button
                className="danger"
                type="button"
                disabled={remove.isPending}
                onClick={() => remove.mutate()}
              >
                {remove.isPending ? "Removendo…" : "Confirmar remoção"}
              </button>
              <button className="ghost" type="button" onClick={() => setConfirmRemove(false)}>
                Cancelar
              </button>
            </>
          ) : null}
          <a className="ghost" href="/admin">
            Voltar ao estoque
          </a>
        </div>
      </form>

      {productId ? (
        <div className="history">
          <h2>Histórico</h2>
          {historyQuery.isPending ? <p className="muted">Carregando histórico…</p> : null}
          {historyQuery.data?.length === 0 ? <p className="muted">Sem edições ainda.</p> : null}
          <ol>
            {(historyQuery.data ?? []).map((entry) => (
              <li key={entry.id}>
                <strong>{entry.editedBy.username}</strong>
                <span>{when.format(new Date(entry.createdAt))}</span>
                <p>
                  {entry.previous.name} · {money.format(Number(entry.previous.price))} → {entry.next.name}{" "}
                  · {money.format(Number(entry.next.price))}
                </p>
              </li>
            ))}
          </ol>
        </div>
      ) : null}
    </main>
  );
}