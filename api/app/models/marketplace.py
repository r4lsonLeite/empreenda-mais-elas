from app.extensions import db
from .base import agora, iso


class Produto(db.Model):
    __tablename__ = "produto"

    id = db.Column(db.Integer, primary_key=True)
    id_vendedora = db.Column(db.Integer, db.ForeignKey("usuario.id"), nullable=False, index=True)
    titulo = db.Column(db.String(120), nullable=False)
    descricao = db.Column(db.Text)
    preco = db.Column(db.Numeric(10, 2), nullable=False)
    estoque = db.Column(db.Integer, nullable=False, default=0)
    categoria = db.Column(db.String(60), nullable=False, index=True)
    tipo = db.Column(db.String(20), nullable=False, default="produto")  # produto | servico
    sku = db.Column(db.String(60), unique=True)
    imagem_url = db.Column(db.String(500))
    removido = db.Column(db.Boolean, nullable=False, default=False)

    vendedora = db.relationship("Usuario")
    anuncio = db.relationship("Anuncio", uselist=False, back_populates="produto", cascade="all, delete-orphan")

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "titulo": self.titulo,
            "descricao": self.descricao,
            "preco": float(self.preco),
            "estoque": self.estoque,
            "categoria": self.categoria,
            "tipo": self.tipo,
            "sku": self.sku,
            "imagem_url": self.imagem_url,
            "anuncio": self.anuncio.to_dict(incluir_produto=False) if self.anuncio else None,
        }


class Anuncio(db.Model):
    __tablename__ = "anuncio"

    id = db.Column(db.Integer, primary_key=True)
    id_produto = db.Column(db.Integer, db.ForeignKey("produto.id"), nullable=False, unique=True)
    status = db.Column(db.String(20), nullable=False, default="ativo")  # ativo | pausado | esgotado
    data_publicacao = db.Column(db.DateTime, nullable=False, default=agora)

    produto = db.relationship("Produto", back_populates="anuncio")

    def to_dict(self, incluir_produto: bool = True) -> dict:
        dados = {"id": self.id, "status": self.status, "data_publicacao": iso(self.data_publicacao)}
        if incluir_produto:
            p = self.produto
            dados.update(
                {
                    "produto_id": p.id,
                    "titulo": p.titulo,
                    "descricao": p.descricao,
                    "preco": float(p.preco),
                    "estoque": p.estoque,
                    "categoria": p.categoria,
                    "tipo": p.tipo,
                    "imagem_url": p.imagem_url,
                    "vendedora": {
                        "id": p.id_vendedora,
                        "nome": p.vendedora.nome,
                        "negocio": p.vendedora.perfil.nome_negocio if p.vendedora.perfil else None,
                    },
                }
            )
        return dados


class Pedido(db.Model):
    __tablename__ = "pedido"

    id = db.Column(db.Integer, primary_key=True)
    id_cliente = db.Column(db.Integer, db.ForeignKey("usuario.id"), nullable=False, index=True)
    endereco_entrega = db.Column(db.String(300))
    modalidade_entrega = db.Column(db.String(20), nullable=False, default="retirada")  # retirada | entrega
    valor_frete = db.Column(db.Numeric(10, 2), nullable=False, default=0)
    valor_total = db.Column(db.Numeric(10, 2), nullable=False)
    status = db.Column(db.String(30), nullable=False, default="aguardando_pagamento")
    data_criacao = db.Column(db.DateTime, nullable=False, default=agora)

    cliente = db.relationship("Usuario")
    itens = db.relationship("ItemPedido", back_populates="pedido", cascade="all, delete-orphan")
    fatura = db.relationship("Fatura", uselist=False, back_populates="pedido", cascade="all, delete-orphan")

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "cliente": {"id": self.id_cliente, "nome": self.cliente.nome},
            "endereco_entrega": self.endereco_entrega,
            "modalidade_entrega": self.modalidade_entrega,
            "valor_frete": float(self.valor_frete),
            "valor_total": float(self.valor_total),
            "status": self.status,
            "data_criacao": iso(self.data_criacao),
            "itens": [i.to_dict() for i in self.itens],
            "fatura": self.fatura.to_dict() if self.fatura else None,
        }


class ItemPedido(db.Model):
    __tablename__ = "item_pedido"

    id = db.Column(db.Integer, primary_key=True)
    id_pedido = db.Column(db.Integer, db.ForeignKey("pedido.id"), nullable=False, index=True)
    id_anuncio = db.Column(db.Integer, db.ForeignKey("anuncio.id"), nullable=False)
    quantidade = db.Column(db.Integer, nullable=False)
    preco_unitario = db.Column(db.Numeric(10, 2), nullable=False)  # preço capturado no momento da compra

    pedido = db.relationship("Pedido", back_populates="itens")
    anuncio = db.relationship("Anuncio")

    def to_dict(self) -> dict:
        produto = self.anuncio.produto
        return {
            "id": self.id,
            "id_anuncio": self.id_anuncio,
            "titulo": produto.titulo,
            "id_vendedora": produto.id_vendedora,
            "vendedora": produto.vendedora.nome,
            "quantidade": self.quantidade,
            "preco_unitario": float(self.preco_unitario),
            "subtotal": float(self.preco_unitario * self.quantidade),
        }
