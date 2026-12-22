import { useEffect, type ReactNode } from "react";
import { useQuery, useQueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ApiError, currentAdmin, logout, type AdminUser } from "../lib/api";
import { getQueryClient } from "../lib/queryClient";
import { useUiStore } from "../lib/store";
import "./app.css";

interface AdminFrameProps {
  apiUrl: string;
  current: "stock" | "create";
  children: (admin: AdminUser) => ReactNode;
}

export default function AdminFrame(props: AdminFrameProps) {
  return (
    <QueryClientProvider client={getQueryClient()}>
      <Frame {...props} />
    </QueryClientProvider>
  );
}

function Frame({ apiUrl, current, children }: AdminFrameProps) {
  const queryClient = useQueryClient();
  const token = useUiStore((state) => state.token);
  const hydrated = useUiStore((state) => state.hydrated);
  const setToken = useUiStore((state) => state.setToken);

  useEffect(() => {
    void useUiStore.persist.rehydrate();
  }, []);

  const meQuery = useQuery({
    queryKey: ["me", apiUrl, token],
    enabled: hydrated && Boolean(token),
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
    if (!hydrated) return;
    if (!token || meQuery.isError) window.location.assign("/login");
  }, [hydrated, token, meQuery.isError]);

  async function onLogout() {
    if (token) await logout(token, apiUrl).catch(() => undefined);
    setToken(null);
    queryClient.removeQueries({ queryKey: ["me"] });
    window.location.assign("/login");
  }

  if (!hydrated || !meQuery.data) {
    return (
      <div className="session-wait">
        <header className="bar">
          <a className="brand" href="/">
            Balcão
          </a>
        </header>
        <div className="shell">
          <p className="muted">Conferindo a sessão…</p>
        </div>
      </div>
    );
  }

  const admin = meQuery.data;

  return (
    <>
      <header className="bar">
        <div className="bar-start">
          <a className="brand" href="/admin">
            Balcão
          </a>
          <nav className="nav" aria-label="Área admin">
            <a
              className={current === "stock" ? "nav-link active" : "nav-link"}
              href="/admin"
              aria-current={current === "stock" ? "page" : undefined}
            >
              Estoque
            </a>
            <a
              className={current === "create" ? "nav-link active" : "nav-link"}
              href="/admin/novo"
              aria-current={current === "create" ? "page" : undefined}
            >
              Cadastro
            </a>
          </nav>
        </div>
        <div className="session">
          <Avatar name={admin.username} />
          <span>
            {admin.username}
            <small>{admin.login}</small>
          </span>
          <button className="ghost" type="button" onClick={() => void onLogout()}>
            Sair
          </button>
        </div>
      </header>
      <div className="shell">{children(admin)}</div>
    </>
  );
}

function Avatar({ name }: { name: string }) {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");

  return (
    <span className="avatar" aria-hidden="true">
      {initials || "A"}
    </span>
  );
}
