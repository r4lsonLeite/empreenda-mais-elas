# Empreenda Mais Elas — Frontend

**O sucesso é construído juntas.** Plataforma que apoia mulheres empreendedoras de baixa renda, de periferias e do interior com diagnóstico do negócio, trilhas de capacitação, mentorias, marketplace e conexão com parceiros e microcrédito.

> Projeto Integrado — Análise e Desenvolvimento de Sistemas (UFCA) · Equipe 03 · Polo Lavras da Mangabeira
> API: repositório [`projeto_integrado_2`](https://github.com/r4lsonLeite/projeto_integrado_2)

## Telas

| Área | Telas |
|---|---|
| Pública | Início, Marketplace, Parceiros, Carrinho, Entrar, Cadastro |
| Empreendedora | Painel com próximo passo, Perfil, Diagnóstico (resultado por área), Trilha, Conteúdo, Mentorias, Minha loja (catálogo e vendas), Compras, Parceiros e crédito, Notificações, Ajuda |
| Cliente | Painel, Marketplace, Carrinho, Pedidos com pagamento PIX/cartão (sandbox) |
| Mentora | Painel, Minha agenda, Sessões (registrar anotações e próximos passos) |
| Administradora | Painel de impacto, Usuárias (cadastro de mentoras), Conteúdos, Mentorias e avaliações, Parceiros e ofertas, Comunicados |

Assistente virtual (FAQ + IA opcional no backend) disponível em todas as telas logadas.

## Como rodar

Requer Node.js 20.19+ (ou 22) e a API rodando em `http://127.0.0.1:7000` (veja o README da API).

```bash
npm install
```

```bash
npm run dev
```

Acesse `http://localhost:5173`. Em desenvolvimento, o Vite encaminha `/api` para a API; para outro endereço, copie `.env.example` para `.env` e ajuste `VITE_API_PROXY`.

Outros comandos: `npm run lint`, `npm run build`, `npm run preview`.

### Dados de teste

Com `SEED_DEMO=true` na API, use as contas de demonstração listadas no README da API (ex.: `maria@demo.empreendamaiselas.app`). Cartões de teste: `4242 4242 4242 4242` (aprovado) e `4000 0000 0000 0002` (recusado), qualquer validade futura e CVV.

## Segurança

- **Nenhuma chave de API no frontend.** Variáveis `VITE_*` acabam no JavaScript público, por isso o projeto não usa nenhuma para segredos; a chave do assistente com IA fica só no backend.
- **Sessão em cookie httpOnly** definido pela API: o JavaScript nunca lê o token. Requisições que alteram dados enviam o cabeçalho anti-CSRF.
- Mesma origem em produção (rewrite `/api/*` no `vercel.json`), sem CORS aberto.
- `vercel.json` aplica cabeçalhos de segurança: CSP, `X-Frame-Options: DENY`, `nosniff`, HSTS, `Referrer-Policy` e `Permissions-Policy`.
- Links externos abrem com `rel="noopener noreferrer"`.
- O CI (`.github/workflows/ci.yml`) roda lint, build e uma verificação de padrões de chaves no código e no bundle.

## Estrutura

```
src/
  lib/          cliente da API (cookies + CSRF), formatação, hook de dados
  context/      sessão, carrinho, avisos
  components/   componentes de interface, layouts, assistente
  pages/
    publico/    início, marketplace, carrinho, parceiros, entrar, cadastro
    app/        área logada (empreendedora, cliente, mentora)
    admin/      área da administração
```

Identidade visual baseada nos cartazes da campanha: tons terracota, sálvia e creme, títulos em Montserrat e textos em Plus Jakarta Sans (fontes servidas pelo próprio site).
