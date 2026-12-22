import { useEffect, type FormEvent } from "react";
import { useMutation, QueryClientProvider } from "@tanstack/react-query";
import { login } from "../lib/api";
import { getQueryClient } from "../lib/queryClient";
import { useUiStore } from "../lib/store";
import "./app.css";

interface LoginProps {
  apiUrl: string;
}

export default function Login(props: LoginProps) {
  return (
    <QueryClientProvider client={getQueryClient()}>
      <LoginForm {...props} />
    </QueryClientProvider>
  );
}

function LoginForm({ apiUrl }: LoginProps) {
  const token = useUiStore((state) => state.token);
  const hydrated = useUiStore((state) => state.hydrated);
  const credentials = useUiStore((state) => state.credentials);
  const message = useUiStore((state) => state.message);
  const setCredentials = useUiStore((state) => state.setCredentials);
  const setToken = useUiStore((state) => state.setToken);
  const setMessage = useUiStore((state) => state.setMessage);

  useEffect(() => {
    void useUiStore.persist.rehydrate();
  }, []);

  useEffect(() => {
    if (hydrated && token) window.location.assign("/admin");
  }, [hydrated, token]);

  const signIn = useMutation({
    mutationFn: () => login(credentials.login, credentials.password, apiUrl),
    onMutate: () => setMessage(null),
    onSuccess: (result) => {
      setToken(result.data.token);
      setCredentials({ password: "" });
      window.location.assign("/admin");
    },
    onError: (error) =>
      setMessage(error instanceof Error ? error.message : "Não foi possível entrar. Tente de novo."),
  });

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    signIn.mutate();
  }

  return (
    <main className="login-page">
      <a className="brand" href="/">
        Balcão
      </a>
      <div>
        <h1>Entrar</h1>
        <p className="muted">Use a conta de administrador para editar o estoque.</p>
      </div>
      <form className="login-form" onSubmit={onSubmit}>
        <label>
          Login
          <input
            value={credentials.login}
            autoComplete="username"
            required
            onChange={(event) => setCredentials({ login: event.target.value })}
          />
        </label>
        <label>
          Senha
          <input
            type="password"
            value={credentials.password}
            autoComplete="current-password"
            required
            onChange={(event) => setCredentials({ password: event.target.value })}
          />
        </label>
        {message ? (
          <p className="notice" role="alert">
            {message}
          </p>
        ) : null}
        <button className="primary" type="submit" disabled={signIn.isPending}>
          {signIn.isPending ? "Entrando…" : "Entrar"}
        </button>
      </form>
      <a className="back" href="/">
        Voltar ao estoque
      </a>
    </main>
  );
}
