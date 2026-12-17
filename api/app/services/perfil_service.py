from app import validacao as v
from app.erros import NaoEncontrado
from app.extensions import db
from app.models import Endereco, PerfilEmpreendedora, Usuario

SETORES = ("alimentacao", "moda", "beleza", "artesanato", "servicos", "comercio", "agricultura", "tecnologia", "outro")
ESTAGIOS = ("ideia", "inicio", "crescimento", "consolidado")


def atualizar(usuario: Usuario, dados: dict) -> Usuario:
    """Passo 4 do fluxograma: completar perfil (setor, estágio, localização)."""
    dados = v.corpo(dados)
    if "nome" in dados:
        usuario.nome = v.texto(dados, "nome", "o nome", minimo=3, maximo=120)
    if "telefone" in dados:
        usuario.telefone = v.telefone(dados)

    if usuario.tipo in ("empreendedora", "mentora"):
        perfil = usuario.perfil or PerfilEmpreendedora()
        usuario.perfil = perfil
        if usuario.tipo == "empreendedora":
            if "setor" in dados:
                perfil.setor = v.escolha(dados, "setor", "o setor", SETORES)
            if "estagio" in dados:
                perfil.estagio = v.escolha(dados, "estagio", "o estágio", ESTAGIOS)
            if "possui_negocio" in dados:
                perfil.possui_negocio = v.booleano(dados, "possui_negocio")
            if "nome_negocio" in dados:
                perfil.nome_negocio = v.texto(dados, "nome_negocio", "o nome do negócio", obrigatorio=False, maximo=120)
        if "descricao" in dados:
            perfil.descricao = v.texto(dados, "descricao", "a descrição", obrigatorio=False, maximo=1000)
        if usuario.tipo == "mentora" and "especialidades" in dados:
            perfil.especialidades = v.texto(dados, "especialidades", "as especialidades", obrigatorio=False, maximo=255)

    if dados.get("endereco") is not None:
        definir_endereco_principal(usuario, dados["endereco"])
    db.session.commit()
    return usuario


def definir_endereco_principal(usuario: Usuario, dados) -> Endereco:
    campos = v.endereco(dados)
    for existente in usuario.enderecos:
        existente.principal = False
    principal = next((e for e in usuario.enderecos if e.cep == campos["cep"] and e.logradouro == campos["logradouro"]), None)
    if principal:
        for chave, valor in campos.items():
            setattr(principal, chave, valor)
    else:
        principal = Endereco(**campos)
        usuario.enderecos.append(principal)
    principal.principal = True
    return principal


def remover_endereco(usuario: Usuario, id_endereco: int) -> None:
    endereco = Endereco.query.filter_by(id=id_endereco, id_usuario=usuario.id).first()
    if not endereco:
        raise NaoEncontrado("Endereço não encontrado.")
    db.session.delete(endereco)
    db.session.commit()
