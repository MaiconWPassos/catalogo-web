export function apiBase(base?: string) {
  return (base || import.meta.env.PUBLIC_API_URL || "http://localhost:3000").replace(/\/$/, "");
}

export interface Product {
  id: number;
  name: string;
  description: string;
  price: number;
  createdAt: string;
  updatedAt: string;
}

export interface AdminUser {
  id: number;
  login: string;
  username: string;
}

export interface LoginResponse {
  token: string;
  tokenType: "Bearer";
  expiresIn: number;
  user: AdminUser;
}

export interface ProductSnapshot {
  name: string;
  description: string;
  price: number;
}

export interface ProductEdit {
  id: number;
  productId: number;
  previous: ProductSnapshot;
  next: ProductSnapshot;
  editedBy: {
    id: number;
    login: string;
    username: string;
  };
  createdAt: string;
}

export type CacheSource = "cache" | "database";

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}

interface ApiResult<T> {
  data: T;
  cache: CacheSource | null;
}

async function request<T>(
  path: string,
  options: RequestInit = {},
  token?: string | null,
  base?: string,
): Promise<ApiResult<T>> {
  const headers = new Headers(options.headers);
  if (options.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const response = await fetch(`${apiBase(base)}${path}`, { ...options, headers });
  const cache = response.headers.get("X-Cache");
  if (response.status === 204) {
    return { data: undefined as T, cache: null };
  }

  const payload = (await response.json().catch(() => null)) as
    | { error?: string }
    | T
    | null;

  if (!response.ok) {
    const message =
      payload && typeof payload === "object" && "error" in payload && payload.error
        ? payload.error
        : "A API não respondeu como esperado";
    throw new ApiError(message, response.status);
  }

  return {
    data: payload as T,
    cache: cache === "cache" || cache === "database" ? cache : null,
  };
}

export function login(loginName: string, password: string, base?: string) {
  return request<LoginResponse>(
    "/auth/login",
    {
      method: "POST",
      body: JSON.stringify({ login: loginName, password }),
    },
    null,
    base,
  );
}

export function currentAdmin(token: string, base?: string) {
  return request<AdminUser>("/auth/me", {}, token, base);
}

export function logout(token: string, base?: string) {
  return request<void>("/auth/logout", { method: "POST" }, token, base);
}

export interface ProductPage {
  items: Product[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export function listProducts(base?: string) {
  return request<Product[]>("/products", {}, null, base);
}

export function listProductPage(
  query: { q?: string; page: number; pageSize: number },
  base?: string,
) {
  const params = new URLSearchParams({
    page: String(query.page),
    pageSize: String(query.pageSize),
  });
  if (query.q?.trim()) params.set("q", query.q.trim());
  return request<ProductPage>(`/products?${params.toString()}`, {}, null, base);
}

export function getProduct(id: number, base?: string) {
  return request<Product>(`/products/${id}`, {}, null, base);
}

export function createProduct(
  token: string,
  input: { name: string; description: string; price: number },
  base?: string,
) {
  return request<Product>(
    "/products",
    { method: "POST", body: JSON.stringify(input) },
    token,
    base,
  );
}

export function updateProduct(
  token: string,
  id: number,
  input: { name?: string; description?: string; price?: number },
  base?: string,
) {
  return request<Product>(
    `/products/${id}`,
    { method: "PUT", body: JSON.stringify(input) },
    token,
    base,
  );
}

export function deleteProduct(token: string, id: number, base?: string) {
  return request<void>(`/products/${id}`, { method: "DELETE" }, token, base);
}

export function productHistory(token: string, id: number, base?: string) {
  return request<ProductEdit[]>(`/products/${id}/history`, {}, token, base);
}
