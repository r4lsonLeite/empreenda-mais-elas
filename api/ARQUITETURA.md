# Documentação Arquitetural — Empreenda Mais Elas

## 1. Visão geral

**Problema.** Mulheres empreendedoras de baixa renda, de periferias e do interior enfrentam crédito negado (42%), renda 21% menor que a dos homens, menos tempo para o negócio por causa da dupla jornada e baixa formalização — além de pouca familiaridade com ferramentas digitais.

**Objetivo do MVP.** Reunir num só lugar, com linguagem simples, a jornada do fluxograma: cadastro → perfil → diagnóstico → trilha (inicial ou acelerada) → mentoria → parceiros/microcrédito → loja e marketplace → métricas → notificações e suporte.

**Usuárias (atores da Sprint 3).** Empreendedora, Cliente, Mentora e Administradora; sistemas externos: Gateway de Pagamentos (sandbox), Sistema de Notificações e Parceiros.

## 2. Modelo arquitetural

Cliente-servidor com **SPA React** e **API REST Flask**, publicados separadamente na Vercel. O frontend encaminha `/api/*` para a API (rewrite), então navegador e API ficam na **mesma origem**: o cookie de sessão httpOnly funciona sem CORS.

```mermaid
flowchart LR
  U[Navegador] -->|HTTPS| F[Frontend React/Vite<br/>Vercel]
  F -->|/api/* rewrite| A[API Flask /api/v1<br/>Vercel Python]
  A --> DB[(PostgreSQL<br/>SQLite em dev)]
  A -.opcional.-> C[Claude API<br/>assistente]
  A -.sandbox.-> G[Gateway de pagamento<br/>simulado]
```

### Camadas da API

| Camada | Pasta | Responsabilidade |
|---|---|---|
| Rotas | `app/api/rotas.py` | HTTP, autenticação por papel (`@autenticada`), serialização. Sem regra de negócio. |
| Serviços | `app/services/*` | Regras de negócio e casos de uso, um módulo por área. |
| Modelos | `app/models/*` | Entidades do DER com SQLAlchemy. |
| Transversal | `security.py`, `validacao.py`, `erros.py`, `config.py` | Sessão/JWT, limite de tentativas, cabeçalhos, validação, erros padronizados, configuração por ambiente. |

### Módulos

| Módulo | Serviço | Casos de uso |
|---|---|---|
| Autenticação | `auth_service` | Cadastrar, entrar, sair, alterar senha |
| Perfil | `perfil_service` | Completar perfil (setor, estágio, negócio ativo, localização) |
| Aprendizagem | `aprendizagem_service` | Diagnóstico (10 questões, 5 dimensões), gerar trilha por lacunas, consumir conteúdos, registrar progresso, gerenciar conteúdos |
| Mentoria | `mentoria_service` | Disponibilizar agenda, agendar (sala Jitsi), conduzir, registrar, cancelar, avaliar |
| Marketplace | `marketplace_service`, `pedido_service` | Catálogo, publicar/pausar anúncio, carrinho → pedido, fatura, pagamento PIX/cartão, acompanhar vendas |
| Parcerias | `parceria_service` | Parceiros, ofertas com critérios de elegibilidade, registrar interesse |
| Suporte | `suporte_service`, `chatbot_service` | Notificações por canal, FAQ, assistente (IA opcional) |
| Métricas | `metricas_service` | Painel da empreendedora e painel de impacto |
| Administração | `admin_service` | Usuárias, mentoras, comunicados |

### Modelo de dados (DER da Sprint 3)

`Usuario` 1–1 `PerfilEmpreendedora`, 1–N `Endereco`, `Diagnostico`, `Trilha` (→ `TrilhaItem` → `Conteudo`), `ProgressoConteudo`, `AgendaMentora` (→ `Mentoria` → `AvaliacaoMentoria`), `Produto` (1–1 `Anuncio`), `Pedido` (→ `ItemPedido`, 1–1 `Fatura` → N `Pagamento`), `Notificacao`, `MetricaEvento`; `Parceiro` → N `OfertaParceiro` (critérios em JSON).

### Regras de negócio garantidas no serviço (e cobertas por testes)

1. E-mail único por usuária.
2. No máximo uma trilha **ativa**; gerar outra marca a anterior como substituída.
3. Trilha exige diagnóstico prévio e perfil completo.
4. Horários da mesma mentora não se sobrepõem; empreendedora não agenda duas sessões no mesmo horário.
5. Anúncio só fica **ativo** com estoque > 0 (esgota automaticamente).
6. `ItemPedido` guarda o preço do momento da compra.
7. Pedido tem uma fatura; uma fatura aceita vários pagamentos (recusado → nova tentativa).
8. Só empreendedora publica produtos; ninguém compra o próprio produto.
9. Ofertas de parceiros indicadas por nível/score/negócio ativo.
10. Toda notificação registra canal, conteúdo e status de envio.
11. Eventos relevantes geram `MetricaEvento` para os painéis.

## 3. Decisões arquiteturais

**API REST + SPA.** Separa interface e regras, permite publicar cada parte na Vercel e documentar a API com Swagger (`/api/v1/docs`, só em desenvolvimento).

**JWT em cookie httpOnly + CSRF.** Em vez de guardar token no `localStorage` (vulnerável a XSS), a sessão vai em cookie httpOnly, `SameSite=Lax`, `Secure` em produção; requisições que alteram dados exigem o cabeçalho `X-CSRF-TOKEN` (double submit).

**Serviços com regras de negócio.** As rotas só traduzem HTTP; toda regra fica testável em `services/`. Erros de negócio usam exceções próprias (`RegraNegocio` 422, `Conflito` 409, `Proibido` 403…) convertidas em JSON `{"message": ...}` com texto pronto para a usuária.

**Configuração só por ambiente.** Nenhum segredo no código; produção não inicia sem chaves fortes e recusa chaves que já vazaram no histórico.

**Pagamentos e notificações externas simulados.** PIX e cartão funcionam em modo sandbox (cartões de teste), e e-mail/WhatsApp ficam registrados como “simulados”. As interfaces de serviço já isolam esses pontos para trocar por provedores reais.

**Assistente com IA opcional.** Com `ANTHROPIC_API_KEY`, o chat usa o modelo Claude com instruções restritas à plataforma; sem chave, falha ou recusa, responde pelo FAQ. A chave nunca chega ao navegador.

## 4. Segurança

Ver a seção “Segurança” do [README](README.md): hashing de senha, limite de tentativas, autorização por papel, validação de entrada, limite de tamanho, cabeçalhos (CSP, HSTS, `X-Frame-Options`), cartões nunca armazenados, Swagger desligado em produção.

## 5. Limitações conhecidas e evolução

- **Banco na Vercel:** sem `DATABASE_URL`, o SQLite em `/tmp` é temporário por instância. Use Postgres (Neon/Supabase).
- **Limite de tentativas em memória:** suficiente para uma instância; em escala, mover para Redis.
- **Pagamentos reais:** integrar um gateway (ex.: Mercado Pago/Pagar.me) com webhooks de confirmação.
- **Notificações reais:** e-mail (SMTP/serviço transacional) e WhatsApp Business API.
- **Migrações de banco:** adotar Alembic antes de alterar o esquema em produção.
