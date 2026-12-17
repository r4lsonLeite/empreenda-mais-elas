# Empreenda Mais Elas — API

Backend da plataforma **Empreenda Mais Elas**, que apoia mulheres empreendedoras de baixa renda, de periferias e do interior com **diagnóstico do negócio, trilhas de capacitação, mentorias, marketplace e conexão com parceiros** (SEBRAE, instituições financeiras e redes de apoio).

> Projeto Integrado — Análise e Desenvolvimento de Sistemas (UFCA) · Equipe 03 · Polo Lavras da Mangabeira
> Frontend: repositório [`empreendamaiselas`](https://github.com/r4lsonLeite/empreendamaiselas)

## O que a API implementa

Segue o fluxograma do Entregável 2 e o catálogo de casos de uso da Sprint 3:

| Passo do fluxograma | Onde está |
|---|---|
| 2–3 Acessar / Cadastro e Login | `POST /auth/cadastro`, `/auth/login`, `/auth/logout`, `GET /auth/me` |
| 4 Completar perfil (setor, estágio, localização) | `GET/PUT /perfil` |
| 5 Diagnóstico | `GET /aprendizagem/diagnostico/questionario`, `POST /aprendizagem/diagnosticos` |
| 6 Possui negócio ativo? | `POST /aprendizagem/trilha/gerar` → trilha **acelerada** (sim) ou **inicial** (não) |
| 7A/7B Cursos / alfabetização digital | `GET /aprendizagem/trilha`, `GET/PUT /aprendizagem/conteudos/{id}[/progresso]` |
| 8A Mentoria | `/mentorias/mentoras`, `/mentorias/agenda`, `/mentorias` (agendar, iniciar, concluir, avaliar) |
| 8B / 9A Parceiros e microcrédito | `GET /parceiros` (com elegibilidade por critérios JSON), `POST /parceiros/ofertas/{id}/interesse` |
| 9B / 7A Loja, catálogo e marketplace | `/marketplace/loja/produtos`, `/marketplace/anuncios`, `/marketplace/pedidos`, pagamentos PIX/cartão (sandbox) |
| 10 Métricas | `GET /metricas/minhas` (empreendedora), `GET /admin/metricas` (impacto) |
| 11 Notificações e suporte | `/notificacoes`, `/suporte/faq`, `/suporte/chat` (FAQ + IA opcional) |

Atores: empreendedora, cliente, mentora e administradora. Regras de negócio da Sprint 3 aplicadas e testadas: e-mail único; no máximo uma trilha ativa; diagnóstico obrigatório antes da trilha; horários de mentora sem sobreposição; anúncio ativo só com estoque; item do pedido guarda o preço da compra; pedido com uma fatura e vários pagamentos; só empreendedora publica produtos; ofertas filtradas por nível/score; notificações registram canal, conteúdo e status; eventos de métrica registrados.

Documentação interativa (Swagger) em `http://127.0.0.1:7000/api/v1/docs` no ambiente de desenvolvimento.

## Como rodar localmente

Requer Python 3.11+.

```bash
python -m venv .venv
```

```bash
source .venv/bin/activate   # Windows: .venv\Scripts\activate
```

```bash
pip install -r requirements.txt -r requirements-dev.txt
```

```bash
cp .env.example .env
```

Edite o `.env`: para uma demonstração, preencha `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `SEED_DEMO=true` e `DEMO_PASSWORD`. Depois:

```bash
python run.py
```

A API sobe em `http://127.0.0.1:7000`. Rode o frontend em seguida (ele encaminha `/api` para essa porta).

### Contas de demonstração

Com `SEED_DEMO=true`, a inicialização cria (todas com a senha definida em `DEMO_PASSWORD`):

| Perfil | E-mail |
|---|---|
| Empreendedora com negócio | `maria@demo.empreendamaiselas.app` |
| Empreendedora com negócio | `francisca@demo.empreendamaiselas.app` |
| Empreendedora sem negócio | `luana@demo.empreendamaiselas.app` |
| Mentoras | `ana.mentora@…`, `carla.mentora@…`, `joana.mentora@demo.empreendamaiselas.app` |
| Cliente | `cliente@demo.empreendamaiselas.app` |
| Administradora | o `ADMIN_EMAIL` configurado |

Para criar ou redefinir a administradora sem reiniciar: `flask --app run criar-admin`.

### Testes

```bash
pytest -q
```

32 testes cobrem autenticação e segurança (cookies httpOnly, CSRF, limite de tentativas, autorização por papel, cabeçalhos), diagnóstico e trilhas, mentorias, marketplace/pagamentos e parceiros/admin. O GitHub Actions roda os testes a cada push (`.github/workflows/ci.yml`).

## Segurança

- **Nenhum segredo no código.** Chaves (`SECRET_KEY`, `JWT_SECRET_KEY`, `ANTHROPIC_API_KEY`, senhas) vêm só de variáveis de ambiente; em produção a API **não inicia** sem `SECRET_KEY`/`JWT_SECRET_KEY` fortes. `.env` está no `.gitignore`; use `.env.example` como modelo.
- **Sessão em cookie httpOnly** (JWT) com proteção **CSRF** (double submit) — o token nunca fica acessível ao JavaScript. Cookies `Secure` em produção.
- **Senhas** com hash (Werkzeug/PBKDF2), política mínima (8+ caracteres, letras e números) e **limite de tentativas** de login por IP + e-mail; mensagem de erro genérica (não revela se o e-mail existe).
- **Autorização por papel** em todas as rotas; ninguém se cadastra como admin ou mentora (mentoras são criadas pela administração com senha temporária exibida uma única vez). Usuária desativada perde o acesso na hora.
- **Validação** de toda entrada (tamanhos, formatos, links só `https`), limite de 1 MB por requisição, cabeçalhos de segurança (CSP, `X-Frame-Options`, `nosniff`, HSTS em produção) e Swagger desligado em produção.
- **Pagamentos em sandbox**: o número completo do cartão e o CVV nunca são gravados nem registrados em log — só “Cartão final 1234”.
- **Chatbot**: a chave da Anthropic fica apenas no servidor; respostas têm limite de taxa e, sem chave ou em caso de erro, o FAQ responde.

### ⚠️ Segredos antigos expostos no histórico do Git

Versões anteriores deste repositório tinham valores fixos no código (`SECRET_KEY`/`JWT_SECRET_KEY` padrão e a senha `admin123` do admin de exemplo). Eles foram removidos do código, mas **continuam visíveis no histórico**. Portanto:

1. Considere esses valores comprometidos: **gere chaves novas** e defina-as na Vercel (o código atual recusa esses valores antigos, mesmo se forem configurados).
2. Se algum ambiente usou `admin123`, **troque a senha** (defina `ADMIN_PASSWORD` e reinicie, ou use `flask --app run criar-admin`).
3. Opcional: reescrever o histórico com [`git filter-repo`](https://github.com/newren/git-filter-repo) (`--replace-text`) e forçar o push na `main` — isso exige combinar com toda a equipe, pois todos precisarão clonar de novo.

## Deploy na Vercel

O `vercel.json` publica `run.py` com `@vercel/python`. Em **Settings → Environment Variables**, configure no mínimo: `SECRET_KEY`, `JWT_SECRET_KEY`, `DATABASE_URL` (Postgres), `ADMIN_EMAIL`, `ADMIN_PASSWORD`; opcionalmente `SEED_DEMO`/`DEMO_PASSWORD` e `ANTHROPIC_API_KEY`.

> Sem `DATABASE_URL`, a Vercel usa SQLite em `/tmp`, que é **temporário e separado por instância**: os dados somem e podem divergir entre requisições. Para a apresentação, use um Postgres gratuito (Neon, Supabase).

O frontend publicado encaminha `/api/*` para esta API pela regra de *rewrite* do `vercel.json` dele, então navegador e API compartilham a mesma origem e os cookies funcionam sem CORS.

## Estrutura

```
app/
  config.py        configurações (só variáveis de ambiente)
  security.py      autenticação, papéis, limite de tentativas, cabeçalhos
  validacao.py     validação de entradas
  models/          entidades do DER (usuário, perfil, diagnóstico, trilha, mentoria, produto, pedido, fatura…)
  services/        regras de negócio por módulo
  api/             rotas REST (flask-restx) em /api/v1
  seed.py          conteúdos, parceiros, admin e dados de demonstração
tests/             pytest
```

Mais detalhes em [ARQUITETURA.md](ARQUITETURA.md).
