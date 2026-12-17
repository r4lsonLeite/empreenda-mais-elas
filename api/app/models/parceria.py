from app.extensions import db


class Parceiro(db.Model):
    __tablename__ = "parceiro"

    id = db.Column(db.Integer, primary_key=True)
    nome = db.Column(db.String(120), nullable=False)
    tipo = db.Column(db.String(40), nullable=False)  # capacitacao | financeiro | rede
    contato = db.Column(db.String(160))
    site = db.Column(db.String(255))
    descricao = db.Column(db.Text)

    ofertas = db.relationship("OfertaParceiro", back_populates="parceiro", cascade="all, delete-orphan")

    def to_dict(self, incluir_ofertas: bool = True) -> dict:
        dados = {
            "id": self.id,
            "nome": self.nome,
            "tipo": self.tipo,
            "contato": self.contato,
            "site": self.site,
            "descricao": self.descricao,
        }
        if incluir_ofertas:
            dados["ofertas"] = [o.to_dict(incluir_parceiro=False) for o in self.ofertas]
        return dados


class OfertaParceiro(db.Model):
    __tablename__ = "oferta_parceiro"

    id = db.Column(db.Integer, primary_key=True)
    id_parceiro = db.Column(db.Integer, db.ForeignKey("parceiro.id"), nullable=False, index=True)
    titulo = db.Column(db.String(160), nullable=False)
    descricao = db.Column(db.Text)
    categoria = db.Column(db.String(40), nullable=False, default="capacitacao")  # capacitacao | microcredito | rede
    criterios_json = db.Column(db.JSON, nullable=False, default=dict)
    url_inscricao = db.Column(db.String(255))
    ativa = db.Column(db.Boolean, nullable=False, default=True)

    parceiro = db.relationship("Parceiro", back_populates="ofertas")

    def to_dict(self, incluir_parceiro: bool = True) -> dict:
        dados = {
            "id": self.id,
            "titulo": self.titulo,
            "descricao": self.descricao,
            "categoria": self.categoria,
            "criterios": self.criterios_json or {},
            "url_inscricao": self.url_inscricao,
            "ativa": self.ativa,
        }
        if incluir_parceiro:
            dados["parceiro"] = {"id": self.parceiro.id, "nome": self.parceiro.nome, "tipo": self.parceiro.tipo}
        return dados
