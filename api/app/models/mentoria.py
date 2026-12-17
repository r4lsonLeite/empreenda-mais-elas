from app.extensions import db
from .base import agora, iso


class AgendaMentora(db.Model):
    __tablename__ = "agenda_mentora"

    id = db.Column(db.Integer, primary_key=True)
    id_mentora = db.Column(db.Integer, db.ForeignKey("usuario.id"), nullable=False, index=True)
    inicio_slot = db.Column(db.DateTime, nullable=False)
    fim_slot = db.Column(db.DateTime, nullable=False)
    disponivel = db.Column(db.Boolean, nullable=False, default=True)

    mentora = db.relationship("Usuario")

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "id_mentora": self.id_mentora,
            "mentora": self.mentora.nome if self.mentora else None,
            "inicio": iso(self.inicio_slot),
            "fim": iso(self.fim_slot),
            "disponivel": self.disponivel,
        }


class Mentoria(db.Model):
    __tablename__ = "mentoria"

    id = db.Column(db.Integer, primary_key=True)
    id_agenda = db.Column(db.Integer, db.ForeignKey("agenda_mentora.id"), nullable=False)
    id_empreendedora = db.Column(db.Integer, db.ForeignKey("usuario.id"), nullable=False, index=True)
    tema = db.Column(db.String(160), nullable=False)
    status = db.Column(db.String(20), nullable=False, default="agendada")  # agendada | em_andamento | concluida | cancelada
    link_sala = db.Column(db.String(255))
    anotacoes = db.Column(db.Text)
    proximos_passos = db.Column(db.Text)
    data_criacao = db.Column(db.DateTime, nullable=False, default=agora)

    agenda = db.relationship("AgendaMentora")
    empreendedora = db.relationship("Usuario")
    avaliacao = db.relationship("AvaliacaoMentoria", uselist=False, back_populates="mentoria", cascade="all, delete-orphan")

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "tema": self.tema,
            "status": self.status,
            "link_sala": self.link_sala if self.status in ("agendada", "em_andamento") else None,
            "anotacoes": self.anotacoes,
            "proximos_passos": self.proximos_passos,
            "inicio": iso(self.agenda.inicio_slot),
            "fim": iso(self.agenda.fim_slot),
            "mentora": {"id": self.agenda.id_mentora, "nome": self.agenda.mentora.nome},
            "empreendedora": {"id": self.id_empreendedora, "nome": self.empreendedora.nome},
            "avaliacao": self.avaliacao.to_dict() if self.avaliacao else None,
            "data_criacao": iso(self.data_criacao),
        }


class AvaliacaoMentoria(db.Model):
    __tablename__ = "avaliacao_mentoria"

    id = db.Column(db.Integer, primary_key=True)
    id_mentoria = db.Column(db.Integer, db.ForeignKey("mentoria.id"), nullable=False, unique=True)
    nota = db.Column(db.Integer, nullable=False)
    comentario = db.Column(db.Text)
    data_avaliacao = db.Column(db.DateTime, nullable=False, default=agora)

    mentoria = db.relationship("Mentoria", back_populates="avaliacao")

    def to_dict(self) -> dict:
        return {"id": self.id, "nota": self.nota, "comentario": self.comentario, "data_avaliacao": iso(self.data_avaliacao)}
