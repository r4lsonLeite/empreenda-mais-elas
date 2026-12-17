# Relatório de Entrega - Engenharia de Software

## Projeto


Empreenda Mais Elas - Plataforma de Apoio ao Empreendedorismo Feminino


## Disciplina

Engenharia de Software (Projeto Integrado III)


## Integrantes

- Marcos Felipe Ferreira Duarte (Matrícula: 2025014117)
- José Junio de Souza Matias (Matrícula: 2025014028)
- José Railson Leite da Silva (Matrícula: 2025019392)

## Professor


Luís Fabrício de Freitas Souza


## Tipo de Entrega (2 arquivos)

Conforme orientação da atividade, esta entrega é composta por exatamente 2 arquivos:
1

1. Relatório de Entrega

- Arquivo: RELATORIO_ENTREGA.md (este arquivo)
- Conteúdo: síntese do trabalho, atendimento aos critérios, evidências e link do repositório


1. Documentação Arquitetural

- Arquivo: ARQUITETURA.md
- Conteúdo: modelo arquitetural, decisões técnicas, padrões, boas práticas, diagramas e evolução

## Repositório GitHub do Projeto



- API: https://github.com/r4lsonLeite/projeto_integrado_2
- Frontend: https://github.com/r4lsonLeite/empreendamaiselas

Observação: o link do repositório deve ser informado no relatório final da equipe para conferência da banca.

## Modelo funcional (versão integrada)

Esta versão junta todo o material produzido até aqui — Entregável 2 (resumo e fluxograma), relatórios das Sprints 1, 1.1 e 2, e a Sprint 3 (casos de uso, catálogo de 14 UCs, DER com 19 entidades e 11 regras de negócio) — num sistema que funciona de ponta a ponta, fiel à proposta “O sucesso é construído juntas”.

### O que dá para demonstrar

1. **Empreendedora nova:** cadastro → completar perfil → diagnóstico (pontuação por área e recomendações) → trilha inicial ou acelerada → aulas com progresso → painel com próximo passo.
2. **Empreendedora com negócio:** cadastrar produtos, publicar no marketplace, acompanhar vendas (enviado/entregue), agendar mentoria e ver ofertas de parceiros indicadas ao seu nível.
3. **Cliente:** navegar no marketplace, carrinho, pedido, pagamento PIX ou cartão (sandbox) e acompanhamento.
4. **Mentora:** abrir horários, iniciar sessão (sala online), registrar anotações e próximos passos, receber avaliação.
5. **Administradora:** painel de impacto, usuárias, cadastro de mentoras, conteúdos, parceiros/ofertas com critérios e comunicados.
6. **Suporte:** notificações em todas as etapas, FAQ e assistente virtual.

### Qualidade

- 32 testes automatizados (pytest) cobrindo regras de negócio e segurança, executados no GitHub Actions.
- Frontend com lint (ESLint) e build verificados no CI.
- Fluxos completos verificados no navegador (Playwright) em desktop e celular.

### Segurança

Nenhuma chave no código; sessão em cookie httpOnly com CSRF; senhas com hash e limite de tentativas; autorização por papel; validação de entradas; cartões nunca armazenados. Segredos antigos que estavam no histórico do Git foram removidos do código e são recusados se reutilizados; devem ser substituídos nas configurações de produção (ver README).

Detalhes técnicos em [ARQUITETURA.md](ARQUITETURA.md).
