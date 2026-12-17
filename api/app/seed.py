"""Dados iniciais.

- Catálogo (conteúdos das trilhas e parceiros): sempre criado, de forma idempotente.
- Administradora: criada a partir de ADMIN_EMAIL/ADMIN_PASSWORD (variáveis de ambiente).
- Dados de demonstração (mentoras, empreendedoras, produtos): apenas com SEED_DEMO=true,
  e as contas só recebem senha utilizável se DEMO_PASSWORD estiver definida.
Nenhuma senha fica escrita no código."""
import logging
import secrets
from datetime import timedelta

from flask import current_app

from .extensions import db
from .models import AgendaMentora, Anuncio, Conteudo, OfertaParceiro, Parceiro, PerfilEmpreendedora, Produto, Usuario
from .models.base import agora

log = logging.getLogger(__name__)

CONTEUDOS = [
    # ---------------- Trilha INICIAL: alfabetização digital + modelo de negócio
    ("Primeiros passos no celular para o seu negócio", "digital", "iniciante", 1,
     "Aprenda o básico do celular para organizar e divulgar o que você faz.",
     "O celular pode ser a sua primeira ferramenta de trabalho.\n\n"
     "1. Crie um e-mail só para o negócio. Ele será usado para cadastros em bancos, redes sociais e na própria plataforma.\n"
     "2. Instale apenas aplicativos de lojas oficiais (Play Store ou App Store) e mantenha o celular atualizado.\n"
     "3. Use uma senha diferente para cada serviço e ative a verificação em duas etapas no WhatsApp.\n"
     "4. Organize fotos em álbuns: um para produtos, outro para comprovantes.\n\n"
     "Atividade: crie o e-mail do seu negócio e um álbum de fotos dos seus produtos."),
    ("WhatsApp Business: atendimento organizado", "digital", "iniciante", 1.5,
     "Perfil comercial, catálogo, respostas rápidas e etiquetas.",
     "O WhatsApp Business é gratuito e separa as conversas da família das conversas com clientes.\n\n"
     "• Perfil comercial: coloque nome do negócio, horário de atendimento, endereço e uma foto bonita.\n"
     "• Mensagem de saudação e de ausência: a cliente sabe que você vai responder.\n"
     "• Respostas rápidas: salve textos como preço, formas de pagamento e prazos.\n"
     "• Etiquetas: marque conversas como “novo pedido”, “pago”, “entregue”.\n"
     "• Catálogo: cadastre produtos com foto, preço e descrição.\n\n"
     "Atividade: configure o perfil comercial e crie três respostas rápidas."),
    ("Do sonho à ideia: validando o que você quer vender", "modelo_negocio", "iniciante", 1,
     "Descubra se existe quem compre antes de investir.",
     "Antes de gastar, converse com possíveis clientes.\n\n"
     "1. Escreva em uma frase: “Eu vendo ___ para ___ que precisam de ___”.\n"
     "2. Pergunte a 10 pessoas do seu bairro se comprariam e quanto pagariam.\n"
     "3. Faça uma pequena quantidade (um lote teste) e venda para conhecidas.\n"
     "4. Anote o que elogiaram e o que reclamaram.\n\n"
     "Validar é aprender rápido gastando pouco. Se ninguém quiser comprar, ajuste a ideia — isso não é fracasso, é pesquisa."),
    ("Modelo de negócio em uma página", "modelo_negocio", "iniciante", 1.5,
     "Canvas simplificado para enxergar o negócio inteiro.",
     "Responda em uma folha, sem pressa:\n\n"
     "• Clientes: quem compra de você?\n"
     "• Proposta de valor: por que compram de você e não de outra pessoa?\n"
     "• Canais: como a cliente fica sabendo e recebe o produto?\n"
     "• Relacionamento: como você mantém contato (WhatsApp, Instagram, feira)?\n"
     "• Receitas: quanto e como você recebe (PIX, dinheiro, cartão)?\n"
     "• Recursos e atividades: o que você precisa ter e fazer?\n"
     "• Parcerias: quem pode ajudar (fornecedoras, outras empreendedoras, SEBRAE)?\n"
     "• Custos: quais são os gastos fixos e variáveis?\n\n"
     "Revise esta página a cada três meses."),
    ("Separando o dinheiro da casa e do negócio", "financas", "iniciante", 1,
     "O primeiro passo para saber se o negócio dá lucro.",
     "Quando tudo fica junto, parece que o negócio dá dinheiro, mas ele pode estar pagando as contas da casa — ou o contrário.\n\n"
     "1. Abra uma conta digital gratuita só para o negócio.\n"
     "2. Defina um “salário” (pró-labore) fixo para você, mesmo que pequeno.\n"
     "3. Anote todas as entradas e saídas, todos os dias, em caderno ou planilha.\n"
     "4. Guarde os comprovantes de compras de material.\n\n"
     "Atividade: anote durante uma semana tudo o que entrou e saiu do negócio."),
    ("Como calcular o preço de venda", "financas", "iniciante", 1.5,
     "Custos, seu tempo e margem de lucro — sem fórmulas difíceis.",
     "Preço não é chute. Some:\n\n"
     "1. Custo do material de uma unidade (ex.: R$ 8,00).\n"
     "2. Seu tempo: quanto quer ganhar por hora × horas gastas (ex.: R$ 10 × 0,5 h = R$ 5,00).\n"
     "3. Parte das despesas fixas (gás, luz, internet) dividida pelas unidades do mês (ex.: R$ 2,00).\n"
     "Custo total = R$ 15,00.\n\n"
     "4. Acrescente a margem de lucro (ex.: 40%): R$ 15,00 × 1,40 = R$ 21,00.\n\n"
     "Compare com o mercado. Se o seu preço ficar muito acima, procure reduzir custos ou mostrar o diferencial do seu produto."),
    ("MEI: o que é e como se formalizar", "formalizacao", "iniciante", 1,
     "Benefícios, obrigações e o passo a passo pelo Portal do Empreendedor.",
     "O Microempreendedor Individual (MEI) é a forma mais simples de ter um CNPJ.\n\n"
     "Benefícios: emitir nota fiscal, vender para empresas, acesso a crédito com juros menores e contribuição ao INSS (aposentadoria, auxílio-maternidade e auxílio-doença).\n\n"
     "Obrigações: pagar o boleto mensal (DAS) e entregar a declaração anual de faturamento.\n\n"
     "A formalização é gratuita e feita no portal oficial do governo (gov.br). Desconfie de sites que cobram para abrir MEI.\n"
     "Confira no portal se a sua atividade é permitida e o limite de faturamento anual vigente."),
    ("Fotos que vendem: divulgação com o celular", "marketing", "iniciante", 1,
     "Luz natural, fundo limpo e descrição que convence.",
     "Uma boa foto vale mais que muitas palavras.\n\n"
     "• Use luz natural, perto de uma janela, sem flash.\n"
     "• Fundo limpo: um pano ou papel de uma cor só.\n"
     "• Mostre detalhes e o produto em uso.\n"
     "• Limpe a lente do celular antes de fotografar.\n\n"
     "Na descrição, diga: o que é, para quem é, tamanho/quantidade, preço e como comprar.\n\n"
     "Atividade: fotografe três produtos seguindo estas dicas e publique no seu catálogo."),
    # ---------------- Trilha ACELERADA: cursos avançados + marketplace
    ("Instagram para negócios locais", "marketing", "intermediario", 2,
     "Perfil profissional, rotina de postagens e vendas pelo direct.",
     "1. Converta para conta profissional e preencha a biografia: o que vende, cidade, como comprar.\n"
     "2. Planeje a semana: 2 posts de produto, 1 de bastidores, 1 depoimento de cliente.\n"
     "3. Use os stories todos os dias — eles mostram que o negócio está ativo.\n"
     "4. Use localização e hashtags da sua cidade.\n"
     "5. Responda rápido: mensagem sem resposta é venda perdida.\n\n"
     "Meça: quais posts geraram mais mensagens? Repita o que funciona."),
    ("Controle de estoque simples", "gestao", "intermediario", 1.5,
     "Evite faltar produto ou ter mercadoria parada.",
     "Monte uma tabela com: produto, quantidade atual, quantidade mínima e data da última compra.\n\n"
     "• Atualize a cada venda ou no fim do dia.\n"
     "• Quando chegar no mínimo, compre ou produza mais.\n"
     "• Uma vez por mês, conte tudo e compare com a tabela.\n"
     "• Produtos parados há mais de 60 dias podem virar promoção.\n\n"
     "No marketplace do Empreenda Mais Elas o estoque baixa sozinho a cada venda e o anúncio pausa quando acaba."),
    ("Nota fiscal e obrigações do MEI", "formalizacao", "intermediario", 1,
     "Emissão de nota, DAS em dia e declaração anual.",
     "• DAS: pague todo mês até a data de vencimento; atrasos geram multa e podem tirar benefícios do INSS.\n"
     "• Nota fiscal: obrigatória ao vender para empresas; para pessoa física é opcional, mas passa confiança.\n"
     "• Relatório mensal de receitas: guarde com as notas de compra.\n"
     "• Declaração anual (DASN-SIMEI): informe o faturamento do ano anterior.\n\n"
     "Organize um lembrete mensal no celular para não esquecer."),
    ("Fluxo de caixa e capital de giro", "financas", "avancado", 2,
     "Planeje entradas e saídas para nunca ficar sem dinheiro.",
     "Fluxo de caixa é a previsão do que vai entrar e sair nas próximas semanas.\n\n"
     "1. Liste as entradas previstas (vendas, encomendas pagas).\n"
     "2. Liste as saídas (fornecedoras, taxas, seu pró-labore).\n"
     "3. Veja o saldo de cada semana. Se ficar negativo, antecipe vendas ou adie compras.\n\n"
     "Capital de giro é o dinheiro reservado para manter o negócio funcionando enquanto as vendas não entram. "
     "Meta: guardar o equivalente a um mês de custos."),
    ("Microcrédito: quando e como usar", "financas", "avancado", 1,
     "Crédito orientado para crescer sem se endividar.",
     "Microcrédito são empréstimos de valor pequeno, com acompanhamento, para quem empreende.\n\n"
     "Use para: comprar equipamento que aumenta a produção, matéria-prima de uma encomenda grande, capital de giro planejado.\n"
     "Evite usar para: pagar outras dívidas sem plano ou despesas da casa.\n\n"
     "Antes de pedir: faça o fluxo de caixa, calcule se a parcela cabe no lucro do mês e compare taxas (CET) entre instituições.\n"
     "Veja na página Parceiros as opções para as quais você é elegível."),
    ("Vendendo on-line: marketplace e entregas", "vendas", "avancado", 1.5,
     "Anúncios que convertem, prazos e logística local.",
     "• Título claro: produto + característica principal (ex.: “Bolo de pote de ninho – 250 g”).\n"
     "• Descrição completa e fotos reais.\n"
     "• Estoque sempre atualizado — anúncio sem estoque frustra a cliente.\n"
     "• Combine prazos realistas e avise quando o pedido sair.\n"
     "• Ofereça retirada local para reduzir custo.\n"
     "• Peça avaliação e indicação após a entrega.\n\n"
     "Atividade: publique dois produtos no marketplace da plataforma."),
    ("Planejamento e metas para crescer", "gestao", "avancado", 2,
     "Metas SMART e indicadores simples do seu negócio.",
     "Metas boas são específicas, mensuráveis, alcançáveis, relevantes e com prazo (SMART).\n"
     "Exemplo: “Vender 40 unidades por mês até março, divulgando 4 vezes por semana”.\n\n"
     "Acompanhe todo mês: faturamento, lucro, número de clientes e clientes que voltaram.\n"
     "Use a página Meu painel da plataforma para ver a sua evolução e leve os números para a mentoria."),
]

PARCEIROS = [
    {"nome": "SEBRAE", "tipo": "capacitacao", "site": "https://sebrae.com.br", "contato": "0800 570 0800",
     "descricao": "Serviço de apoio às micro e pequenas empresas: cursos, consultorias e orientação para formalização.",
     "ofertas": [
         {"titulo": "Cursos gratuitos de empreendedorismo", "categoria": "capacitacao", "criterios": {},
          "url_inscricao": "https://sebrae.com.br/sites/PortalSebrae/cursosonline",
          "descricao": "Cursos on-line gratuitos sobre gestão, finanças, vendas e marketing."},
         {"titulo": "Orientação para formalização como MEI", "categoria": "capacitacao", "criterios": {"possui_negocio": True},
          "url_inscricao": "https://sebrae.com.br/sites/PortalSebrae/mei",
          "descricao": "Atendimento para quem já vende e quer se formalizar com segurança."},
     ]},
    {"nome": "Banco do Nordeste – Crediamigo", "tipo": "financeiro", "site": "https://www.bnb.gov.br", "contato": "Agências BNB",
     "descricao": "Programa de microcrédito produtivo orientado para empreendedores do Nordeste.",
     "ofertas": [
         {"titulo": "Microcrédito produtivo orientado", "categoria": "microcredito",
          "criterios": {"possui_negocio": True, "score_min": 40},
          "url_inscricao": "https://www.bnb.gov.br/crediamigo",
          "descricao": "Crédito com acompanhamento de agente para capital de giro e investimento."},
     ]},
    {"nome": "Caixa Econômica Federal", "tipo": "financeiro", "site": "https://www.caixa.gov.br", "contato": "Agências Caixa",
     "descricao": "Linhas de crédito e conta para MEI.",
     "ofertas": [
         {"titulo": "Conta e crédito para MEI", "categoria": "microcredito",
          "criterios": {"possui_negocio": True, "niveis": ["intermediario", "avancado"]},
          "url_inscricao": "https://www.caixa.gov.br/empresa",
          "descricao": "Para negócios formalizados que querem investir em crescimento."},
     ]},
    {"nome": "Rede Mulheres Empreendedoras do Cariri", "tipo": "rede", "contato": "Polo UAB Lavras da Mangabeira",
     "descricao": "Rede local de troca de experiências, feiras e compras coletivas (exemplo acadêmico).",
     "ofertas": [
         {"titulo": "Encontros mensais e feira colaborativa", "categoria": "rede", "criterios": {},
          "url_inscricao": None,
          "descricao": "Participe dos encontros presenciais e exponha seus produtos na feira do polo."},
         {"titulo": "Primeiros passos acompanhados", "categoria": "capacitacao", "criterios": {"niveis": ["iniciante"]},
          "url_inscricao": None,
          "descricao": "Grupo de apoio para quem está começando, com encontros semanais de alfabetização digital."},
     ]},
]


def semear_catalogo() -> None:
    if Conteudo.query.first() is None:
        for titulo, categoria, nivel, horas, descricao, corpo in CONTEUDOS:
            db.session.add(Conteudo(titulo=titulo, categoria=categoria, nivel=nivel, carga_horaria_h=horas, descricao=descricao, corpo=corpo))
    if Parceiro.query.first() is None:
        for dados in PARCEIROS:
            parceiro = Parceiro(**{k: dados.get(k) for k in ("nome", "tipo", "site", "contato", "descricao")})
            for oferta in dados["ofertas"]:
                parceiro.ofertas.append(OfertaParceiro(
                    titulo=oferta["titulo"], categoria=oferta["categoria"], criterios_json=oferta["criterios"],
                    url_inscricao=oferta["url_inscricao"], descricao=oferta["descricao"],
                ))
            db.session.add(parceiro)
    db.session.commit()


def garantir_admin() -> None:
    cfg = current_app.config
    email, senha = cfg.get("ADMIN_EMAIL"), cfg.get("ADMIN_PASSWORD")
    if not email or not senha:
        if not Usuario.query.filter_by(tipo="admin").first():
            log.warning("Nenhuma administradora configurada. Defina ADMIN_EMAIL e ADMIN_PASSWORD ou rode `flask --app run criar-admin`.")
        return
    if len(senha) < 10:
        raise RuntimeError("ADMIN_PASSWORD deve ter pelo menos 10 caracteres.")
    if not Usuario.query.filter_by(email=email).first():
        admin = Usuario(nome=cfg.get("ADMIN_NAME") or "Administradora", email=email, tipo="admin")
        admin.definir_senha(senha)
        db.session.add(admin)
        db.session.commit()


def _usuario_demo(nome, email, tipo, senha, **perfil) -> Usuario:
    usuario = Usuario.query.filter_by(email=email).first()
    if usuario:
        return usuario
    usuario = Usuario(nome=nome, email=email, tipo=tipo, telefone="(88) 90000-0000")
    usuario.definir_senha(senha)
    if perfil:
        usuario.perfil = PerfilEmpreendedora(**perfil)
    db.session.add(usuario)
    db.session.flush()
    return usuario


def semear_demo() -> None:
    cfg = current_app.config
    if not cfg.get("SEED_DEMO") or Usuario.query.filter_by(email="ana.mentora@demo.empreendamaiselas.app").first():
        return
    senha = cfg.get("DEMO_PASSWORD") or secrets.token_urlsafe(24)  # sem DEMO_PASSWORD, as contas ficam sem acesso
    d = "demo.empreendamaiselas.app"

    mentoras = [
        _usuario_demo("Ana Beatriz Lima", f"ana.mentora@{d}", "mentora", senha, especialidades="Finanças, precificação, microcrédito",
                      descricao="Contadora há 12 anos, ajuda pequenas empreendedoras a organizar as contas."),
        _usuario_demo("Carla Menezes", f"carla.mentora@{d}", "mentora", senha, especialidades="Marketing digital, Instagram, fotografia",
                      descricao="Social media e fotógrafa, especialista em negócios locais."),
        _usuario_demo("Joana Ferreira", f"joana.mentora@{d}", "mentora", senha, especialidades="Formalização MEI, gestão, planejamento",
                      descricao="Consultora de gestão com experiência em associações e cooperativas do Cariri."),
    ]
    maria = _usuario_demo("Maria do Socorro Alves", f"maria@{d}", "empreendedora", senha, setor="alimentacao", estagio="crescimento",
                          possui_negocio=True, nome_negocio="Doces da Socorro", descricao="Bolos e doces caseiros sob encomenda.")
    francisca = _usuario_demo("Francisca Rodrigues", f"francisca@{d}", "empreendedora", senha, setor="artesanato", estagio="inicio",
                              possui_negocio=True, nome_negocio="Fios do Sertão", descricao="Crochê e bordado artesanal.")
    _usuario_demo("Luana Souza", f"luana@{d}", "empreendedora", senha, setor="beleza", estagio="ideia", possui_negocio=False)
    _usuario_demo("Pedro Cliente", f"cliente@{d}", "cliente", senha)

    base = agora().replace(minute=0, second=0, microsecond=0)
    for i, mentora in enumerate(mentoras):
        for dia in (1, 2, 4, 6):
            inicio = base + timedelta(days=dia, hours=(i * 2) - base.hour + 13)
            db.session.add(AgendaMentora(id_mentora=mentora.id, inicio_slot=inicio, fim_slot=inicio + timedelta(hours=1)))

    produtos = [
        (maria, "Bolo de pote de ninho com morango", "Bolo de pote 250 g, feito no dia.", "12.00", 20, "alimentacao"),
        (maria, "Caixa de brigadeiros gourmet (12 un.)", "Brigadeiros tradicionais, de ninho e de paçoca.", "30.00", 10, "alimentacao"),
        (maria, "Bolo de aniversário sob encomenda", "Bolo de 2 kg com recheio à escolha. Encomenda com 3 dias.", "90.00", 5, "alimentacao"),
        (francisca, "Tapete de crochê redondo", "Tapete de 80 cm em barbante cru, feito à mão.", "85.00", 4, "artesanato"),
        (francisca, "Kit 4 sousplats de crochê", "Sousplats coloridos para mesa posta.", "120.00", 3, "casa"),
        (francisca, "Pano de prato bordado", "Pano de algodão com bordado de flores do sertão.", "25.00", 15, "artesanato"),
    ]
    for dona, titulo, descricao, preco, estoque, categoria in produtos:
        produto = Produto(id_vendedora=dona.id, titulo=titulo, descricao=descricao, preco=preco, estoque=estoque, categoria=categoria)
        produto.anuncio = Anuncio(status="ativo")
        db.session.add(produto)
    db.session.commit()


def inicializar() -> None:
    semear_catalogo()
    garantir_admin()
    semear_demo()
