from app.extensions import db
from .base import agora, iso


class Notificacao(db.Model):
    __tablename__ = "notificacao"

    id = db.Column(db.Integer, primary_key=True)
    id_usuario = db.Column(db.Integer, db.ForeignKey("usuario.id"), nullable=False, index=True)
    canal = db.Column(db.String(20), nullable=False, default="app")  # app | email | whatsapp
    titulo = db.Column(db.String(160), nullable=False)
    conteudo = db.Column(db.Text, nullable=False)
    data_envio = db.Column(db.DateTime, nullable=False, default=agora)
    status_envio = db.Column(db.String(20), nullable=False, default="enviada")  # enviada | simulada | falha
    lida = db.Column(db.Boolean, nullable=False, default=False)
    link = db.Column(db.String(200))

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "canal": self.canal,
            "titulo": self.titulo,
            "conteudo": self.conteudo,
            "data_envio": iso(self.data_envio),
            "status_envio": self.status_envio,
            "lida": self.lida,
            "link": self.link,
        }


class MetricaEvento(db.Model):
    __tablename__ = "metrica_evento"

    id = db.Column(db.Integer, primary_key=True)
    id_usuario = db.Column(db.Integer, db.ForeignKey("usuario.id"), index=True)
    tipo_evento = db.Column(db.String(60), nullable=False, index=True)
    referencia_id = db.Column(db.String(60))
    data_evento = db.Column(db.DateTime, nullable=False, default=agora, index=True)

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "id_usuario": self.id_usuario,
            "tipo_evento": self.tipo_evento,
            "referencia_id": self.referencia_id,
            "data_evento": iso(self.data_evento),
        }
