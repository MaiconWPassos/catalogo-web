# cache-aside-web

Interface do estudo de cache-aside. Astro renderiza a primeira lista de produtos no servidor e um componente React, com Zustand e React Query, cuida do catálogo, do login e do histórico.

O navegador chama a API em `PUBLIC_API_URL` (padrão `http://api.localhost`). No cluster, o SSR busca os produtos em `API_URL` (`http://api.cache-aside.svc.cluster.local:8090`), porque `api.localhost` dentro do pod aponta para o próprio container.

## Local

```bash
npm install
npm run dev
```

Abra `http://localhost:4321`. O estoque é público. `http://localhost:4321/login` entra na área admin em `/admin`. O login de estudo da API é `admin` / `admin123`. A lista mostra se a resposta veio do Redis ou do Postgres.

## Kubernetes

Os manifests ficam em `k8s/`. O processo Node do Astro responde cada visita com a lista já renderizada. O Gateway publica o site em `http://app.localhost`. A imagem é `ghcr.io/maiconwpassos/cache-aside-web` e o CI grava a tag em `k8s/kustomization.yaml`. A Application do Argo CD está no repositório `cache-aside-infra-k8s`.

O primeiro deploy só sobe depois que o CI publica a imagem e o pacote do GHCR fica público.
