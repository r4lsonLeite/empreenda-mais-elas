"""UC Gerenciar Usuários/Conteúdos e comunicação em massa."""
import secrets

from app import validacao as v
from app.erros import Conflito, ErroValidacao, NaoEncontrado, RegraNegocio
from app.extensions import db
from app.models import PerfilEmpreendedora, Usuario
from app.models.usuario import TIPOS_USUARIO

from . import suporte_service


def listar_usuarias(params: dict) -> list[dict]:
    consulta = Usuario.query
    tipo = params.get("tipo")
    if tipo in TIPOS_USUARIO:
        consulta = consulta.filter_by(tipo=tipo)
    busca = (params.get("q") or "").strip()[:80]
    if busca:
        termo = f"%{busca}%"
        consulta = consulta.filter((Usuario.nome.ilike(termo)) | (Usuario.email.ilike(termo)))
    return [u.to_dict(incluir_perfil=True) for u in consulta.order_by(Usuario.data_cadastro.desc()).limit(500).all()]


def alterar_status(admin: Usuario, id_usuario: int, dados: dict) -> Usuario:
    dados = v.corpo(dados)
    usuario = db.session.get(Usuario, id_usuario)
    if not usuario:
        raise NaoEncontrado("Usuária não encontrada.")
    if usuario.id == admin.id:
        raise RegraNegocio("Você não pode alterar o status da sua própria conta.")
    usuario.status = v.escolha(dados, "status", "o status", ("ativo", "inativo"))
    db.session.commit()
    return usuario


def criar_mentora(dados: dict) -> dict:
    dados = v.corpo(dados)
    email = v.email(dados)
    if Usuario.query.filter_by(email=email).first():
        raise Conflito("Este e-mail já está cadastrado.")
    senha_temporaria = secrets.token_urlsafe(9) + "7a"
    mentora = Usuario(
        nome=v.texto(dados, "nome", "o nome", minimo=3, maximo=120), email=email, tipo="mentora", telefone=v.telefone(dados),
    )
    mentora.definir_senha(senha_temporaria)
    mentora.perfil = PerfilEmpreendedora(
        especialidades=v.texto(dados, "especialidades", "as especialidades", maximo=255),
        descricao=v.texto(dados, "descricao", "a apresentação", obrigatorio=False, maximo=1000),
    )
    db.session.add(mentora)
    db.session.flush()
    suporte_service.notificar(mentora.id, "Bem-vinda, mentora!", "Cadastre seus horários disponíveis em “Minha agenda” e altere sua senha no perfil.", link="/app/agenda")
    db.session.commit()
    # A senha temporária é exibida uma única vez para a administração repassar.
    return {"usuario": mentora.to_dict(incluir_perfil=True), "senha_temporaria": senha_temporaria}


def enviar_comunicado(dados: dict) -> dict:
    dados = v.corpo(dados)
    destino = v.escolha(dados, "destino", "o público", ("todas", "empreendedora", "cliente", "mentora"))
    canal = v.escolha(dados, "canal", "o canal", suporte_service.CANAIS, obrigatorio=False, padrao="app")
    titulo = v.texto(dados, "titulo", "o título", minimo=3, maximo=160)
    conteudo = v.texto(dados, "conteudo", "a mensagem", minimo=3, maximo=2000)
    consulta = Usuario.query.filter(Usuario.status == "ativo", Usuario.tipo != "admin")
    if destino != "todas":
        consulta = consulta.filter_by(tipo=destino)
    usuarias = consulta.all()
    if not usuarias:
        raise ErroValidacao("Nenhuma usuária encontrada para este público.")
    for usuaria in usuarias:
        suporte_service.notificar(usuaria.id, titulo, conteudo, canal=canal)
    db.session.commit()
    return {"enviadas": len(usuarias), "canal": canal, "status": "enviada" if canal == "app" else "simulada"}


def historico_notificacoes(limite: int = 100) -> list[dict]:
    from app.models import Notificacao

    linhas = Notificacao.query.order_by(Notificacao.data_envio.desc(), Notificacao.id.desc()).limit(limite).all()
    return [{**n.to_dict(), "usuario": db.session.get(Usuario, n.id_usuario).nome} for n in linhas]
