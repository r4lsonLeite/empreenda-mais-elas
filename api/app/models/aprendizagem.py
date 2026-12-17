from app.extensions import db
from .base import agora, iso


class Diagnostico(db.Model):
    __tablename__ = "diagnostico"

    id = db.Column(db.Integer, primary_key=True)
    id_usuario = db.Column(db.Integer, db.ForeignKey("usuario.id"), nullable=False, index=True)
    data_aplicacao = db.Column(db.DateTime, nullable=False, default=agora)
    score_inicial = db.Column(db.Integer, nullable=False)
    nivel = db.Column(db.String(20), nullable=False)  # iniciante | intermediario | avancado
    respostas_json = db.Column(db.JSON, nullable=False)
    resultado_json = db.Column(db.JSON, nullable=False)  # pontuação por dimensão, gaps e recomendações

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "data_aplicacao": iso(self.data_aplicacao),
            "score": self.score_inicial,
            "nivel": self.nivel,
            "respostas": self.respostas_json,
            **(self.resultado_json or {}),
        }


class Conteudo(db.Model):
    __tablename__ = "conteudo"

    id = db.Column(db.Integer, primary_key=True)
    titulo = db.Column(db.String(160), nullable=False)
    descricao = db.Column(db.Text)
    categoria = db.Column(db.String(40), nullable=False, index=True)
    nivel = db.Column(db.String(20), nullable=False, default="iniciante")  # trilha inicial x acelerada
    corpo = db.Column(db.Text)  # material didático em texto simples
    url = db.Column(db.String(255), unique=True)
    carga_horaria_h = db.Column(db.Float, nullable=False, default=1)
    visibilidade = db.Column(db.String(20), nullable=False, default="publico")  # publico | rascunho

    def to_dict(self, completo: bool = False) -> dict:
        dados = {
            "id": self.id,
            "titulo": self.titulo,
            "descricao": self.descricao,
            "categoria": self.categoria,
            "nivel": self.nivel,
            "url": self.url,
            "carga_horaria_h": self.carga_horaria_h,
            "visibilidade": self.visibilidade,
        }
        if completo:
            dados["corpo"] = self.corpo
        return dados


class Trilha(db.Model):
    __tablename__ = "trilha"

    id = db.Column(db.Integer, primary_key=True)
    id_usuario = db.Column(db.Integer, db.ForeignKey("usuario.id"), nullable=False, index=True)
    id_diagnostico = db.Column(db.Integer, db.ForeignKey("diagnostico.id"), nullable=False)
    tipo = db.Column(db.String(20), nullable=False)  # inicial | acelerada
    status = db.Column(db.String(20), nullable=False, default="ativa")  # ativa | concluida | substituida
    data_criacao = db.Column(db.DateTime, nullable=False, default=agora)
    data_conclusao = db.Column(db.DateTime)

    itens = db.relationship("TrilhaItem", back_populates="trilha", order_by="TrilhaItem.ordem", cascade="all, delete-orphan")


class TrilhaItem(db.Model):
    __tablename__ = "trilha_item"

    id = db.Column(db.Integer, primary_key=True)
    id_trilha = db.Column(db.Integer, db.ForeignKey("trilha.id"), nullable=False, index=True)
    id_conteudo = db.Column(db.Integer, db.ForeignKey("conteudo.id"), nullable=False)
    ordem = db.Column(db.Integer, nullable=False)
    obrigatorio = db.Column(db.Boolean, nullable=False, default=True)
    meta = db.Column(db.String(200))

    trilha = db.relationship("Trilha", back_populates="itens")
    conteudo = db.relationship("Conteudo")


class ProgressoConteudo(db.Model):
    __tablename__ = "progresso_conteudo"
    __table_args__ = (db.UniqueConstraint("id_usuario", "id_conteudo", name="uq_progresso_usuario_conteudo"),)

    id = db.Column(db.Integer, primary_key=True)
    id_usuario = db.Column(db.Integer, db.ForeignKey("usuario.id"), nullable=False, index=True)
    id_conteudo = db.Column(db.Integer, db.ForeignKey("conteudo.id"), nullable=False)
    status = db.Column(db.String(20), nullable=False, default="nao_iniciado")  # nao_iniciado | em_andamento | concluido
    percentual = db.Column(db.Integer, nullable=False, default=0)
    ultimo_acesso = db.Column(db.DateTime, nullable=False, default=agora)

    def to_dict(self) -> dict:
        return {
            "id_conteudo": self.id_conteudo,
            "status": self.status,
            "percentual": self.percentual,
            "ultimo_acesso": iso(self.ultimo_acesso),
        }
