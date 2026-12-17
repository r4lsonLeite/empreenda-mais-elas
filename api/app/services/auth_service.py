from app import validacao as v
from app.erros import Conflito, NaoAutenticado
from app.extensions import db
from app.models import PerfilEmpreendedora, Usuario
from app.models.usuario import TIPOS_AUTOCADASTRO
from app.security import ip_cliente, limitador_login

from . import suporte_service


def cadastrar(dados: dict) -> Usuario:
    """UC Cadastrar Usuária. Apenas empreendedora ou cliente podem se autocadastrar;
    mentoras são criadas pela administração e administradoras por variável de ambiente."""
    dados = v.corpo(dados)
    nome = v.texto(dados, "nome", "o nome", minimo=3, maximo=120)
    email = v.email(dados)
    senha = v.senha_forte(dados)
    telefone = v.telefone(dados)
    tipo = v.escolha(dados, "tipo", "o tipo de conta", TIPOS_AUTOCADASTRO, obrigatorio=False, padrao="empreendedora")

    if Usuario.query.filter_by(email=email).first():
        raise Conflito("Este e-mail já está cadastrado.")

    usuario = Usuario(nome=nome, email=email, telefone=telefone, tipo=tipo)
    usuario.definir_senha(senha)
    if tipo == "empreendedora":
        usuario.perfil = PerfilEmpreendedora()
    db.session.add(usuario)
    db.session.flush()
    suporte_service.registrar_evento(usuario.id, "cadastro", usuario.id)
    boas_vindas = (
        "Que bom ter você aqui! Complete seu perfil e responda ao diagnóstico para receber sua trilha personalizada."
        if tipo == "empreendedora"
        else "Explore o marketplace e apoie negócios de mulheres da sua região."
    )
    suporte_service.notificar(usuario.id, "Bem-vinda ao Empreenda Mais Elas!", boas_vindas, link="/app")
    db.session.commit()
    return usuario


def autenticar(dados: dict) -> Usuario:
    dados = v.corpo(dados)
    email = (dados.get("email") or "").strip().lower() if isinstance(dados.get("email"), str) else ""
    senha = dados.get("senha") if isinstance(dados.get("senha"), str) else ""
    chave = f"{ip_cliente()}|{email}"
    limitador_login.verificar(chave)

    usuario = Usuario.query.filter_by(email=email).first() if email else None
    # Mensagem única para e-mail inexistente ou senha errada (evita enumeração de contas).
    if not usuario or not usuario.verificar_senha(senha):
        limitador_login.registrar_falha(chave)
        raise NaoAutenticado("E-mail ou senha incorretos.")
    if not usuario.ativo:
        raise NaoAutenticado("Conta desativada. Fale com a administração.")
    limitador_login.limpar(chave)
    suporte_service.registrar_evento(usuario.id, "login")
    db.session.commit()
    return usuario


def alterar_senha(usuario: Usuario, dados: dict) -> None:
    dados = v.corpo(dados)
    if not usuario.verificar_senha(dados.get("senha_atual") or ""):
        raise NaoAutenticado("Senha atual incorreta.")
    usuario.definir_senha(v.senha_forte(dados, "nova_senha"))
    db.session.commit()
