"""Conexão com parceiros (SEBRAE, instituições financeiras, redes) e microcrédito."""
from app import validacao as v
from app.erros import ErroValidacao, NaoEncontrado
from app.extensions import db
from app.models import OfertaParceiro, Parceiro, Usuario

from . import aprendizagem_service, suporte_service

TIPOS_PARCEIRO = ("capacitacao", "financeiro", "rede")
CATEGORIAS_OFERTA = ("capacitacao", "microcredito", "rede")


def elegivel(criterios: dict, diagnostico, possui_negocio: bool) -> bool:
    """Regra do DER: critérios (JSON) filtram a elegibilidade por score/nível."""
    criterios = criterios or {}
    if not criterios:
        return True
    if diagnostico is None:
        return False
    if "niveis" in criterios and diagnostico.nivel not in criterios["niveis"]:
        return False
    if "score_min" in criterios and diagnostico.score_inicial < criterios["score_min"]:
        return False
    if "score_max" in criterios and diagnostico.score_inicial > criterios["score_max"]:
        return False
    if "possui_negocio" in criterios and bool(criterios["possui_negocio"]) != possui_negocio:
        return False
    return True


def listar(usuario: Usuario | None) -> dict:
    parceiros = Parceiro.query.order_by(Parceiro.nome).all()
    diagnostico = aprendizagem_service.ultimo_diagnostico(usuario.id) if usuario else None
    possui_negocio = bool(usuario and usuario.perfil and usuario.perfil.possui_negocio)
    resultado = []
    for parceiro in parceiros:
        dados = parceiro.to_dict(incluir_ofertas=False)
        ofertas = []
        for oferta in parceiro.ofertas:
            if not oferta.ativa and not (usuario and usuario.tipo == "admin"):
                continue
            item = oferta.to_dict(incluir_parceiro=False)
            item["elegivel"] = elegivel(oferta.criterios_json, diagnostico, possui_negocio) if usuario else None
            ofertas.append(item)
        dados["ofertas"] = ofertas
        resultado.append(dados)
    return {"parceiros": resultado, "tem_diagnostico": diagnostico is not None}


def registrar_interesse(usuario: Usuario, id_oferta: int) -> dict:
    oferta = db.session.get(OfertaParceiro, id_oferta)
    if not oferta or not oferta.ativa:
        raise NaoEncontrado("Oferta não encontrada.")
    suporte_service.registrar_evento(usuario.id, f"interesse_{oferta.categoria}", oferta.id)
    suporte_service.notificar(
        usuario.id, f"Conexão com {oferta.parceiro.nome}",
        f"Registramos seu interesse em “{oferta.titulo}”. Siga o link de inscrição para continuar.",
        link=oferta.url_inscricao,
    )
    db.session.commit()
    return {"url_inscricao": oferta.url_inscricao, "mensagem": "Interesse registrado!"}


def salvar_parceiro(dados: dict, parceiro: Parceiro | None = None) -> Parceiro:
    dados = v.corpo(dados)
    parceiro = parceiro or Parceiro()
    parceiro.nome = v.texto(dados, "nome", "o nome", minimo=2, maximo=120)
    parceiro.tipo = v.escolha(dados, "tipo", "o tipo", TIPOS_PARCEIRO)
    parceiro.contato = v.texto(dados, "contato", "o contato", obrigatorio=False, maximo=160)
    parceiro.site = v.url(dados, "site", "o site")
    parceiro.descricao = v.texto(dados, "descricao", "a descrição", obrigatorio=False, maximo=1000)
    db.session.add(parceiro)
    db.session.commit()
    return parceiro


def salvar_oferta(dados: dict, oferta: OfertaParceiro | None = None) -> OfertaParceiro:
    dados = v.corpo(dados)
    oferta = oferta or OfertaParceiro()
    id_parceiro = v.inteiro(dados, "id_parceiro", "o parceiro")
    if not db.session.get(Parceiro, id_parceiro):
        raise NaoEncontrado("Parceiro não encontrado.")
    oferta.id_parceiro = id_parceiro
    oferta.titulo = v.texto(dados, "titulo", "o título", minimo=3, maximo=160)
    oferta.descricao = v.texto(dados, "descricao", "a descrição", obrigatorio=False, maximo=2000)
    oferta.categoria = v.escolha(dados, "categoria", "a categoria", CATEGORIAS_OFERTA)
    oferta.url_inscricao = v.url(dados, "url_inscricao", "o link de inscrição")
    oferta.ativa = v.booleano(dados, "ativa", True)
    criterios = dados.get("criterios") or {}
    if not isinstance(criterios, dict):
        raise ErroValidacao("Critérios devem ser um objeto JSON.")
    limpos = {}
    if criterios.get("niveis"):
        niveis = criterios["niveis"]
        if not isinstance(niveis, list) or not set(niveis) <= set(aprendizagem_service.NIVEIS):
            raise ErroValidacao("Níveis inválidos nos critérios.")
        limpos["niveis"] = niveis
    for chave in ("score_min", "score_max"):
        if criterios.get(chave) not in (None, ""):
            limpos[chave] = v.inteiro(criterios, chave, chave, minimo=0, maximo=100)
    if isinstance(criterios.get("possui_negocio"), bool):
        limpos["possui_negocio"] = criterios["possui_negocio"]
    oferta.criterios_json = limpos
    db.session.add(oferta)
    db.session.commit()
    return oferta
