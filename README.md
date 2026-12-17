# Empreenda Mais Elas

**O sucesso é construído juntas.** Plataforma que apoia mulheres empreendedoras de baixa renda, de periferias e do interior com diagnóstico do negócio, trilhas de capacitação, mentorias, marketplace e conexão com parceiros e microcrédito.

> Projeto Integrado — Análise e Desenvolvimento de Sistemas (UFCA) · Equipe 03 · Polo Lavras da Mangabeira

| Pasta | O que é | Detalhes |
|---|---|---|
| [`api/`](api) | API REST em Flask (Python) | [api/README.md](api/README.md), [arquitetura](api/ARQUITETURA.md), [relatório](api/RELATORIO_ENTREGA.md) |
| [`web/`](web) | Interface em React + Vite + Tailwind | [web/README.md](web/README.md) |

## Rodar localmente

Em um terminal, a API (Python 3.11+):

```bash
cd api && python -m venv .venv && source .venv/bin/activate
```

```bash
pip install -r requirements.txt -r requirements-dev.txt && cp .env.example .env
```

Edite `api/.env` (para demonstração: `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `SEED_DEMO=true`, `DEMO_PASSWORD`) e rode:

```bash
python run.py
```

Em outro terminal, a interface (Node.js 20.19+ ou 22):

```bash
cd web && npm install && npm run dev
```

Acesse http://localhost:5173.

## Testes

```bash
cd api && pytest -q
```

```bash
cd web && npm run lint && npm run build
```

O GitHub Actions (`.github/workflows/ci.yml`) roda os dois e verifica se há chaves no código.

## Deploy na Vercel

Crie **dois projetos** na Vercel apontando para este repositório:

1. **API** — *Root Directory* `api`. Variáveis obrigatórias: `SECRET_KEY`, `JWT_SECRET_KEY` (32+ caracteres aleatórios), `DATABASE_URL` (Postgres, ex.: Neon), `ADMIN_EMAIL`, `ADMIN_PASSWORD`. Opcionais: `SEED_DEMO`, `DEMO_PASSWORD`, `ANTHROPIC_API_KEY`.
2. **Web** — *Root Directory* `web`. Em `web/vercel.json`, troque o endereço do *rewrite* `/api/*` pelo domínio do projeto da API.

## Segurança

Nenhuma chave fica no código: tudo vem de variáveis de ambiente (modelos em `api/.env.example` e `web/.env.example`). Este repositório começa com histórico limpo; os segredos antigos que apareciam no histórico dos repositórios anteriores não estão aqui e são recusados pela API se reutilizados. Detalhes em [api/README.md](api/README.md#segurança).
