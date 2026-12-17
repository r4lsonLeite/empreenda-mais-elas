"""UCs Realizar Diagnóstico de Perfil, Gerar Trilha Personalizada e Consumir Conteúdos."""
from sqlalchemy.exc import IntegrityError

from app import validacao as v
from app.erros import Conflito, ErroValidacao, NaoEncontrado, RegraNegocio
from app.extensions import db
from app.models import Conteudo, Diagnostico, ProgressoConteudo, Trilha, TrilhaItem, Usuario
from app.models.base import agora

from . import suporte_service

DIMENSOES = {
    "digital": "Uso de tecnologia",
    "gestao": "Gestão e organização",
    "financas": "Finanças",
    "marketing": "Divulgação e vendas",
    "formalizacao": "Formalização",
}

# Categoria de conteúdo -> dimensão do diagnóstico que ela fortalece.
CATEGORIA_DIMENSAO = {
    "digital": "digital",
    "modelo_negocio": "gestao",
    "gestao": "gestao",
    "financas": "financas",
    "marketing": "marketing",
    "vendas": "marketing",
    "formalizacao": "formalizacao",
}

# Questionário em linguagem simples. Cada opção vale de 0 a 3 pontos.
QUESTOES = [
    {"id": "q1", "dimensao": "digital", "texto": "Como você usa o celular no dia a dia?", "opcoes": [
        {"id": "a", "texto": "Quase só para ligações", "pontos": 0},
        {"id": "b", "texto": "Uso WhatsApp para conversar", "pontos": 1},
        {"id": "c", "texto": "Uso WhatsApp e redes sociais com facilidade", "pontos": 2},
        {"id": "d", "texto": "Uso aplicativos de banco, vendas e organização", "pontos": 3}]},
    {"id": "q2", "dimensao": "digital", "texto": "Você já vendeu ou atendeu clientes pela internet?", "opcoes": [
        {"id": "a", "texto": "Nunca", "pontos": 0},
        {"id": "b", "texto": "Algumas vezes, pelo WhatsApp", "pontos": 1},
        {"id": "c", "texto": "Com frequência, por WhatsApp ou Instagram", "pontos": 2},
        {"id": "d", "texto": "Tenho loja on-line ou catálogo digital", "pontos": 3}]},
    {"id": "q3", "dimensao": "gestao", "texto": "Você sabe explicar o que vende, para quem e por que comprariam de você?", "opcoes": [
        {"id": "a", "texto": "Ainda estou pensando na ideia", "pontos": 0},
        {"id": "b", "texto": "Tenho uma ideia, mas não sei quem é meu cliente", "pontos": 1},
        {"id": "c", "texto": "Sei o que vendo e para quem", "pontos": 2},
        {"id": "d", "texto": "Sim, e sei o que me diferencia da concorrência", "pontos": 3}]},
    {"id": "q4", "dimensao": "gestao", "texto": "Como você organiza pedidos, estoque e tarefas?", "opcoes": [
        {"id": "a", "texto": "Não organizo, vou de cabeça", "pontos": 0},
        {"id": "b", "texto": "Anoto em papel às vezes", "pontos": 1},
        {"id": "c", "texto": "Anoto sempre, em caderno ou planilha", "pontos": 2},
        {"id": "d", "texto": "Uso planilha ou aplicativo com metas", "pontos": 3}]},
    {"id": "q5", "dimensao": "financas", "texto": "O dinheiro do negócio fica separado do dinheiro da casa?", "opcoes": [
        {"id": "a", "texto": "Não, é tudo junto", "pontos": 0},
        {"id": "b", "texto": "Tento separar, mas acabo misturando", "pontos": 1},
        {"id": "c", "texto": "Separo na maior parte do tempo", "pontos": 2},
        {"id": "d", "texto": "Sim, tenho conta e controle separados", "pontos": 3}]},
    {"id": "q6", "dimensao": "financas", "texto": "Como você define o preço do que vende?", "opcoes": [
        {"id": "a", "texto": "Copio o preço de outras pessoas", "pontos": 0},
        {"id": "b", "texto": "Somo o material e coloco um pouco a mais", "pontos": 1},
        {"id": "c", "texto": "Considero custos, meu tempo e despesas", "pontos": 2},
        {"id": "d", "texto": "Calculo custos, margem de lucro e acompanho resultados", "pontos": 3}]},
    {"id": "q7", "dimensao": "marketing", "texto": "Como as pessoas conhecem o seu negócio?", "opcoes": [
        {"id": "a", "texto": "Ainda não divulgo", "pontos": 0},
        {"id": "b", "texto": "Só no boca a boca", "pontos": 1},
        {"id": "c", "texto": "Boca a boca e redes sociais", "pontos": 2},
        {"id": "d", "texto": "Tenho plano de divulgação e clientes que voltam", "pontos": 3}]},
    {"id": "q8", "dimensao": "marketing", "texto": "Você tem fotos e descrições dos seus produtos ou serviços?", "opcoes": [
        {"id": "a", "texto": "Não tenho", "pontos": 0},
        {"id": "b", "texto": "Tenho algumas fotos", "pontos": 1},
        {"id": "c", "texto": "Tenho fotos e descrições da maioria", "pontos": 2},
        {"id": "d", "texto": "Tenho catálogo completo e atualizado", "pontos": 3}]},
    {"id": "q9", "dimensao": "formalizacao", "texto": "Seu negócio é formalizado (MEI ou CNPJ)?", "opcoes": [
        {"id": "a", "texto": "Não sei o que é isso", "pontos": 0},
        {"id": "b", "texto": "Sei o que é, mas não sou formalizada", "pontos": 1},
        {"id": "c", "texto": "Estou me formalizando", "pontos": 2},
        {"id": "d", "texto": "Sim, sou MEI ou tenho CNPJ", "pontos": 3}]},
    {"id": "q10", "dimensao": "formalizacao", "texto": "Você conhece opções de crédito e apoio para negócios?", "opcoes": [
        {"id": "a", "texto": "Não conheço nenhuma", "pontos": 0},
        {"id": "b", "texto": "Já ouvi falar, mas não sei como acessar", "pontos": 1},
        {"id": "c", "texto": "Conheço e sei onde procurar", "pontos": 2},
        {"id": "d", "texto": "Já usei crédito ou apoio de instituições", "pontos": 3}]},
]

RECOMENDACOES = {
    "digital": "Fortaleça o uso do celular e do WhatsApp Business para atender e vender.",
    "gestao": "Organize sua ideia em um modelo de negócio simples e controle pedidos e estoque.",
    "financas": "Separe o dinheiro da casa e do negócio e aprenda a calcular o preço certo.",
    "marketing": "Capriche nas fotos e descrições e divulgue com regularidade nas redes.",
    "formalizacao": "Conheça o MEI e as opções de crédito e apoio disponíveis para você.",
}


def questionario() -> dict:
    return {
        "dimensoes": DIMENSOES,
        "questoes": [
            {"id": q["id"], "dimensao": q["dimensao"], "texto": q["texto"],
             "opcoes": [{"id": o["id"], "texto": o["texto"]} for o in q["opcoes"]]}
            for q in QUESTOES
        ],
    }


def calcular(respostas: dict) -> dict:
    """Calcula pontuação geral (0-100), nível, pontuação por dimensão e gaps."""
    pontos = {d: 0 for d in DIMENSOES}
    maximo = {d: 0 for d in DIMENSOES}
    for questao in QUESTOES:
        escolhida = respostas.get(questao["id"])
        opcao = next((o for o in questao["opcoes"] if o["id"] == escolhida), None)
        if opcao is None:
            raise ErroValidacao(f"Responda à pergunta: {questao['texto']}")
        pontos[questao["dimensao"]] += opcao["pontos"]
        maximo[questao["dimensao"]] += 3

    por_dimensao = {d: round(pontos[d] * 100 / maximo[d]) for d in DIMENSOES}
    score = round(sum(pontos.values()) * 100 / sum(maximo.values()))
    nivel = "iniciante" if score < 40 else "intermediario" if score < 70 else "avancado"
    gaps = sorted((d for d, p in por_dimensao.items() if p < 60), key=lambda d: por_dimensao[d])
    return {
        "score": score,
        "nivel": nivel,
        "dimensoes": por_dimensao,
        "gaps": gaps,
        "recomendacoes": [RECOMENDACOES[g] for g in gaps] or ["Ótima base! Siga para conteúdos avançados e mentorias de crescimento."],
    }


def realizar_diagnostico(usuario: Usuario, dados: dict) -> Diagnostico:
    dados = v.corpo(dados)
    respostas = dados.get("respostas")
    if not isinstance(respostas, dict):
        raise ErroValidacao("Envie as respostas do questionário.")
    respostas = {str(k): str(val) for k, val in respostas.items() if str(k) in {q["id"] for q in QUESTOES}}
    resultado = calcular(respostas)

    diagnostico = Diagnostico(
        id_usuario=usuario.id,
        score_inicial=resultado["score"],
        nivel=resultado["nivel"],
        respostas_json=respostas,
        resultado_json={"dimensoes": resultado["dimensoes"], "gaps": resultado["gaps"], "recomendacoes": resultado["recomendacoes"]},
    )
    db.session.add(diagnostico)
    db.session.flush()
    suporte_service.registrar_evento(usuario.id, "diagnostico_realizado", diagnostico.id)
    suporte_service.notificar(
        usuario.id, "Diagnóstico concluído",
        f"Sua pontuação foi {resultado['score']}/100 (nível {resultado['nivel']}). Gere sua trilha personalizada!",
        link="/app/trilha",
    )
    db.session.commit()
    return diagnostico


def ultimo_diagnostico(id_usuario: int) -> Diagnostico | None:
    return Diagnostico.query.filter_by(id_usuario=id_usuario).order_by(Diagnostico.data_aplicacao.desc(), Diagnostico.id.desc()).first()


def gerar_trilha(usuario: Usuario) -> Trilha:
    """Gera a trilha conforme o fluxograma: com negócio ativo -> trilha ACELERADA
    (cursos avançados + marketplace); sem negócio -> trilha INICIAL (alfabetização
    digital + modelo de negócio). O diagnóstico é pré-requisito."""
    diagnostico = ultimo_diagnostico(usuario.id)
    if not diagnostico:
        raise RegraNegocio("Responda ao diagnóstico antes de gerar sua trilha.")
    perfil = usuario.perfil
    if not perfil or not perfil.completo:
        raise RegraNegocio("Complete seu perfil (setor e estágio) antes de gerar sua trilha.")

    tipo = "acelerada" if perfil.possui_negocio else "inicial"
    gaps = (diagnostico.resultado_json or {}).get("gaps", [])

    publicados = Conteudo.query.filter_by(visibilidade="publico")
    if tipo == "inicial":
        candidatos = publicados.filter(Conteudo.nivel == "iniciante").all()
    else:
        candidatos = publicados.filter(Conteudo.nivel.in_(["intermediario", "avancado"])).all()
        # Lacunas de base também entram na trilha acelerada, como reforço.
        candidatos += [c for c in publicados.filter(Conteudo.nivel == "iniciante").all() if CATEGORIA_DIMENSAO.get(c.categoria) in gaps[:2]]
    if not candidatos:
        raise RegraNegocio("Ainda não há conteúdos publicados para gerar a trilha.")

    def prioridade(conteudo: Conteudo):
        dimensao = CATEGORIA_DIMENSAO.get(conteudo.categoria)
        posicao_gap = gaps.index(dimensao) if dimensao in gaps else len(gaps)
        return (0 if conteudo.nivel == "iniciante" and tipo == "acelerada" else 1, posicao_gap, conteudo.id)

    candidatos = sorted({c.id: c for c in candidatos}.values(), key=prioridade)

    # Regra: no máximo 1 trilha ATIVA por empreendedora.
    for anterior in Trilha.query.filter_by(id_usuario=usuario.id, status="ativa").all():
        anterior.status = "substituida"

    trilha = Trilha(id_usuario=usuario.id, id_diagnostico=diagnostico.id, tipo=tipo)
    for ordem, conteudo in enumerate(candidatos, start=1):
        dimensao = CATEGORIA_DIMENSAO.get(conteudo.categoria)
        obrigatorio = dimensao in gaps or conteudo.nivel == ("iniciante" if tipo == "inicial" else "avancado") or not gaps
        trilha.itens.append(TrilhaItem(
            id_conteudo=conteudo.id, ordem=ordem, obrigatorio=obrigatorio,
            meta=f"Concluir em até {ordem * 3} dias" if obrigatorio else "Opcional — aprofunde quando puder",
        ))
    db.session.add(trilha)
    db.session.flush()
    suporte_service.registrar_evento(usuario.id, f"trilha_{tipo}_gerada", trilha.id)
    suporte_service.notificar(usuario.id, "Sua trilha está pronta", f"Trilha {tipo} com {len(trilha.itens)} conteúdos.", link="/app/trilha")
    db.session.commit()
    return trilha


def _progressos(id_usuario: int) -> dict[int, ProgressoConteudo]:
    return {p.id_conteudo: p for p in ProgressoConteudo.query.filter_by(id_usuario=id_usuario).all()}


def serializar_trilha(trilha: Trilha) -> dict:
    progressos = _progressos(trilha.id_usuario)
    itens = []
    for item in trilha.itens:
        progresso = progressos.get(item.id_conteudo)
        itens.append({
            "id": item.id,
            "ordem": item.ordem,
            "obrigatorio": item.obrigatorio,
            "meta": item.meta,
            "conteudo": item.conteudo.to_dict(),
            "progresso": progresso.to_dict() if progresso else {"status": "nao_iniciado", "percentual": 0},
        })
    obrigatorios = [i for i in itens if i["obrigatorio"]] or itens
    percentual = round(sum(i["progresso"]["percentual"] for i in obrigatorios) / len(obrigatorios)) if obrigatorios else 0
    return {
        "id": trilha.id,
        "tipo": trilha.tipo,
        "status": trilha.status,
        "data_criacao": trilha.data_criacao.isoformat() + "Z",
        "data_conclusao": trilha.data_conclusao.isoformat() + "Z" if trilha.data_conclusao else None,
        "percentual": percentual,
        "concluidos": sum(1 for i in itens if i["progresso"]["status"] == "concluido"),
        "total": len(itens),
        "itens": itens,
    }


def trilha_ativa(id_usuario: int) -> Trilha | None:
    return Trilha.query.filter_by(id_usuario=id_usuario, status="ativa").first()


def obter_conteudo(usuario: Usuario, id_conteudo: int) -> dict:
    conteudo = db.session.get(Conteudo, id_conteudo)
    if not conteudo or (conteudo.visibilidade != "publico" and usuario.tipo != "admin"):
        raise NaoEncontrado("Conteúdo não encontrado.")
    dados = conteudo.to_dict(completo=True)
    progresso = ProgressoConteudo.query.filter_by(id_usuario=usuario.id, id_conteudo=id_conteudo).first()
    dados["progresso"] = progresso.to_dict() if progresso else {"status": "nao_iniciado", "percentual": 0}
    return dados


def registrar_progresso(usuario: Usuario, id_conteudo: int, dados: dict) -> dict:
    dados = v.corpo(dados)
    percentual = v.inteiro(dados, "percentual", "o percentual", minimo=0, maximo=100)
    conteudo = db.session.get(Conteudo, id_conteudo)
    if not conteudo or conteudo.visibilidade != "publico":
        raise NaoEncontrado("Conteúdo não encontrado.")

    progresso = ProgressoConteudo.query.filter_by(id_usuario=usuario.id, id_conteudo=id_conteudo).first()
    if not progresso:
        # Duas requisições simultâneas (ex.: duas abas) não podem gerar erro 500 pela
        # restrição única (usuária, conteúdo): a segunda reaproveita o registro criado.
        # Nada mais foi gravado nesta requisição até aqui, então o rollback é seguro.
        try:
            progresso = ProgressoConteudo(id_usuario=usuario.id, id_conteudo=id_conteudo)
            db.session.add(progresso)
            db.session.flush()
        except IntegrityError:
            db.session.rollback()
            progresso = ProgressoConteudo.query.filter_by(id_usuario=usuario.id, id_conteudo=id_conteudo).one()
        else:
            suporte_service.registrar_evento(usuario.id, "conteudo_iniciado", id_conteudo)
    ja_concluido = progresso.status == "concluido"
    progresso.percentual = max(progresso.percentual or 0, percentual)  # progresso nunca regride
    progresso.status = "concluido" if progresso.percentual >= 100 else "em_andamento" if progresso.percentual > 0 else "nao_iniciado"
    progresso.ultimo_acesso = agora()
    if progresso.status == "concluido" and not ja_concluido:
        suporte_service.registrar_evento(usuario.id, "conteudo_concluido", id_conteudo)
    db.session.flush()

    trilha = trilha_ativa(usuario.id)
    trilha_concluida = False
    if trilha:
        resumo = serializar_trilha(trilha)
        obrigatorios = [i for i in resumo["itens"] if i["obrigatorio"]]
        if obrigatorios and all(i["progresso"]["status"] == "concluido" for i in obrigatorios):
            trilha.status = "concluida"
            trilha.data_conclusao = agora()
            trilha_concluida = True
            suporte_service.registrar_evento(usuario.id, "trilha_concluida", trilha.id)
            suporte_service.notificar(
                usuario.id, "Parabéns, trilha concluída! 🎉",
                "Você concluiu todos os conteúdos obrigatórios. Refaça o diagnóstico para medir sua evolução.",
                link="/app/diagnostico",
            )
    db.session.commit()
    return {"progresso": progresso.to_dict(), "trilha_concluida": trilha_concluida}


CATEGORIAS = tuple(CATEGORIA_DIMENSAO)
NIVEIS = ("iniciante", "intermediario", "avancado")


def salvar_conteudo(dados: dict, conteudo: Conteudo | None = None) -> Conteudo:
    """UC Gerenciar Usuários/Conteúdos (administração)."""
    dados = v.corpo(dados)
    conteudo = conteudo or Conteudo()
    conteudo.titulo = v.texto(dados, "titulo", "o título", minimo=3, maximo=160)
    conteudo.descricao = v.texto(dados, "descricao", "a descrição", obrigatorio=False, maximo=500)
    conteudo.categoria = v.escolha(dados, "categoria", "a categoria", CATEGORIAS)
    conteudo.nivel = v.escolha(dados, "nivel", "o nível", NIVEIS)
    conteudo.corpo = v.texto(dados, "corpo", "o texto da aula", obrigatorio=False, maximo=20000)
    url = v.url(dados, "url", "o link")
    if url and Conteudo.query.filter(Conteudo.url == url, Conteudo.id != (conteudo.id or 0)).first():
        raise Conflito("Já existe um conteúdo com este link.")
    conteudo.url = url
    horas = dados.get("carga_horaria_h", 1)
    try:
        conteudo.carga_horaria_h = max(0.25, min(float(horas), 200))
    except (TypeError, ValueError):
        raise ErroValidacao("Carga horária inválida.") from None
    conteudo.visibilidade = v.escolha(dados, "visibilidade", "a visibilidade", ("publico", "rascunho"), obrigatorio=False, padrao="publico")
    if not conteudo.corpo and not conteudo.url:
        raise ErroValidacao("Informe o texto da aula ou um link para o material.")
    db.session.add(conteudo)
    db.session.commit()
    return conteudo
