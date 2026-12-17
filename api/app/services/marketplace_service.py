"""UCs Publicar Produto/Serviço, Gerenciar Catálogo e Navegar Marketplace."""
from sqlalchemy import or_

from app import validacao as v
from app.erros import Conflito, NaoEncontrado, RegraNegocio
from app.extensions import db
from app.models import Anuncio, ItemPedido, Produto, Usuario
from app.models.base import agora

from . import suporte_service

CATEGORIAS = ("alimentacao", "moda", "beleza", "artesanato", "casa", "servicos", "outros")


def navegar(params: dict) -> list[dict]:
    consulta = Anuncio.query.join(Produto).join(Usuario, Usuario.id == Produto.id_vendedora).filter(
        Anuncio.status == "ativo", Produto.removido.is_(False), Produto.estoque > 0, Usuario.status == "ativo"
    )
    busca = (params.get("q") or "").strip()[:80]
    if busca:
        termo = f"%{busca}%"
        consulta = consulta.filter(or_(Produto.titulo.ilike(termo), Produto.descricao.ilike(termo)))
    categoria = params.get("categoria")
    if categoria in CATEGORIAS:
        consulta = consulta.filter(Produto.categoria == categoria)
    vendedora = params.get("vendedora")
    if vendedora and str(vendedora).isdigit():
        consulta = consulta.filter(Produto.id_vendedora == int(vendedora))
    return [a.to_dict() for a in consulta.order_by(Anuncio.data_publicacao.desc()).limit(200).all()]


def detalhe_anuncio(id_anuncio: int) -> dict:
    anuncio = db.session.get(Anuncio, id_anuncio)
    if not anuncio or anuncio.status != "ativo" or anuncio.produto.removido:
        raise NaoEncontrado("Anúncio não encontrado ou indisponível.")
    return anuncio.to_dict()


def meus_produtos(vendedora: Usuario) -> list[dict]:
    produtos = Produto.query.filter_by(id_vendedora=vendedora.id, removido=False).order_by(Produto.id.desc()).all()
    return [p.to_dict() for p in produtos]


def _produto_da_vendedora(vendedora: Usuario, id_produto: int) -> Produto:
    produto = Produto.query.filter_by(id=id_produto, id_vendedora=vendedora.id, removido=False).first()
    if not produto:
        raise NaoEncontrado("Produto não encontrado no seu catálogo.")
    return produto


def _sincronizar_anuncio(produto: Produto) -> None:
    """Regra: anúncio só pode estar ATIVO se o produto tiver estoque > 0."""
    if produto.anuncio:
        if produto.estoque <= 0 and produto.anuncio.status == "ativo":
            produto.anuncio.status = "esgotado"
        elif produto.estoque > 0 and produto.anuncio.status == "esgotado":
            produto.anuncio.status = "ativo"


def salvar_produto(vendedora: Usuario, dados: dict, id_produto: int | None = None) -> Produto:
    dados = v.corpo(dados)
    produto = _produto_da_vendedora(vendedora, id_produto) if id_produto else Produto(id_vendedora=vendedora.id)
    produto.titulo = v.texto(dados, "titulo", "o título", minimo=3, maximo=120)
    produto.descricao = v.texto(dados, "descricao", "a descrição", obrigatorio=False, maximo=2000)
    produto.preco = v.dinheiro(dados, "preco", "o preço")
    produto.estoque = v.inteiro(dados, "estoque", "o estoque", minimo=0, maximo=100000)
    produto.categoria = v.escolha(dados, "categoria", "a categoria", CATEGORIAS)
    produto.tipo = v.escolha(dados, "tipo", "o tipo", ("produto", "servico"), obrigatorio=False, padrao="produto")
    produto.imagem_url = v.url(dados, "imagem_url", "o link da imagem")
    sku = v.texto(dados, "sku", "o código (SKU)", obrigatorio=False, maximo=60)
    if sku and Produto.query.filter(Produto.sku == sku, Produto.id != (produto.id or 0)).first():
        raise Conflito("Já existe um produto com este código (SKU).")
    produto.sku = sku
    _sincronizar_anuncio(produto)
    db.session.add(produto)
    db.session.flush()
    if not id_produto:
        suporte_service.registrar_evento(vendedora.id, "produto_cadastrado", produto.id)
    db.session.commit()
    return produto


def publicar(vendedora: Usuario, id_produto: int) -> Produto:
    produto = _produto_da_vendedora(vendedora, id_produto)
    if produto.estoque <= 0:
        raise RegraNegocio("Adicione estoque antes de publicar o anúncio.")
    if produto.anuncio:
        produto.anuncio.status = "ativo"
        produto.anuncio.data_publicacao = agora()
    else:
        produto.anuncio = Anuncio(status="ativo")
        suporte_service.registrar_evento(vendedora.id, "anuncio_publicado", produto.id)
    db.session.commit()
    return produto


def pausar(vendedora: Usuario, id_produto: int) -> Produto:
    produto = _produto_da_vendedora(vendedora, id_produto)
    if not produto.anuncio:
        raise RegraNegocio("Este produto ainda não foi publicado.")
    produto.anuncio.status = "pausado"
    db.session.commit()
    return produto


def remover(vendedora: Usuario, id_produto: int) -> None:
    produto = _produto_da_vendedora(vendedora, id_produto)
    vendido = produto.anuncio and ItemPedido.query.filter_by(id_anuncio=produto.anuncio.id).first()
    if vendido:
        # Mantém o histórico de pedidos: remove do catálogo sem apagar o registro.
        produto.removido = True
        produto.anuncio.status = "pausado"
    else:
        db.session.delete(produto)
    db.session.commit()
