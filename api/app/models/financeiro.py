from app.extensions import db
from .base import agora, iso


class Fatura(db.Model):
    __tablename__ = "fatura"

    id = db.Column(db.Integer, primary_key=True)
    id_pedido = db.Column(db.Integer, db.ForeignKey("pedido.id"), nullable=False, unique=True)  # 1 fatura por pedido
    valor = db.Column(db.Numeric(10, 2), nullable=False)
    vencimento = db.Column(db.DateTime, nullable=False)
    status = db.Column(db.String(20), nullable=False, default="aberta")  # aberta | paga | cancelada
    data_emissao = db.Column(db.DateTime, nullable=False, default=agora)

    pedido = db.relationship("Pedido", back_populates="fatura")
    pagamentos = db.relationship("Pagamento", back_populates="fatura", cascade="all, delete-orphan", order_by="Pagamento.id")

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "valor": float(self.valor),
            "vencimento": iso(self.vencimento),
            "status": self.status,
            "data_emissao": iso(self.data_emissao),
            "pagamentos": [p.to_dict() for p in self.pagamentos],
        }


class Pagamento(db.Model):
    __tablename__ = "pagamento"

    id = db.Column(db.Integer, primary_key=True)
    id_fatura = db.Column(db.Integer, db.ForeignKey("fatura.id"), nullable=False, index=True)
    meio = db.Column(db.String(20), nullable=False)  # pix | cartao
    valor = db.Column(db.Numeric(10, 2), nullable=False)
    data_pagto = db.Column(db.DateTime)
    transacao_gateway = db.Column(db.String(80), unique=True, nullable=False)
    status = db.Column(db.String(20), nullable=False, default="pendente")  # pendente | aprovado | recusado | expirado
    detalhe = db.Column(db.String(200))  # ex.: "Cartão final 4242" — nunca o número completo
    pix_copia_e_cola = db.Column(db.Text)

    fatura = db.relationship("Fatura", back_populates="pagamentos")

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "meio": self.meio,
            "valor": float(self.valor),
            "status": self.status,
            "data_pagto": iso(self.data_pagto),
            "transacao_gateway": self.transacao_gateway,
            "detalhe": self.detalhe,
            "pix_copia_e_cola": self.pix_copia_e_cola if self.status == "pendente" else None,
        }
