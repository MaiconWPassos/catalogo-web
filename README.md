# Catálogo de produtos — interface

Interface do catálogo. O Astro renderiza a primeira lista de produtos no servidor. Um componente React, com Zustand e React Query, cuida do catálogo, do login e do histórico.

O desenho do sistema está em [catalogo](https://github.com/MaiconWPassos/cache-aside-pattern). A API está em [catalogo-api](https://github.com/MaiconWPassos/cache-aside-api).

## Papel neste sistema

```mermaid
flowchart LR
  browser["Navegador"] --> web["Interface"]
  web -->|"SSR"| api["API"]
  browser -->|"catálogo, login e admin"| api
  api --> redis["Redis"]
  api --> pg["Postgres"]
```

| Endereço | Quem chama | Para quê |
| --- | --- | --- |
| `API_URL` | o processo Node da interface | SSR da lista |
| `PUBLIC_API_URL` | o navegador | catálogo, login, admin e histórico. Padrão: `http://localhost:3000` |

## Fluxo da página inicial

```mermaid
sequenceDiagram
  participant B as Navegador
  participant W as Astro
  participant A as API

  B->>W: GET /
  W->>A: GET /products
  A-->>W: lista e X-Cache
  W-->>B: HTML com o estoque
  B->>A: GET /products para atualizar
  A-->>B: JSON e X-Cache
```

O estoque em `/` é público. `/login` autentica. `/admin` edita produto e mostra o histórico, e volta para o login quando não há sessão. A lista mostra se a resposta veio do Redis ou do Postgres.

## Local

Suba a API antes, como descrito no README dela.

```bash
npm install
npm run dev
```

Abra `http://localhost:4321`. O administrador inicial é `admin` / `admin123`.
