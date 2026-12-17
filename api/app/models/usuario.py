from werkzeug.security import check_password_hash, generate_password_hash

from app.extensions import db
from .base import agora, iso

TIPOS_USUARIO = ("empreendedora", "cliente", "mentora", "admin")
TIPOS_AUTOCADASTRO = ("empreendedora", "cliente")


class Usuario(db.Model):
    __tablename__ = "usuario"

    id = db.Column(db.Integer, primary_key=True)
    nome = db.Column(db.String(120), nullable=False)
    email = db.Column(db.String(160), nullable=False, unique=True, index=True)
    senha_hash = db.Column(db.String(255), nullable=False)
    tipo = db.Column(db.String(20), nullable=False, default="empreendedora", index=True)
    telefone = db.Column(db.String(30))
    data_cadastro = db.Column(db.DateTime, nullable=False, default=agora)
    status = db.Column(db.String(20), nullable=False, default="ativo")

    perfil = db.relationship("PerfilEmpreendedora", uselist=False, back_populates="usuario", cascade="all, delete-orphan")
    enderecos = db.relationship("Endereco", back_populates="usuario", cascade="all, delete-orphan")

    def definir_senha(self, senha: str) -> None:
        self.senha_hash = generate_password_hash(senha)

    def verificar_senha(self, senha: str) -> bool:
        return check_password_hash(self.senha_hash, senha)

    @property
    def ativo(self) -> bool:
        return self.status == "ativo"

    def to_dict(self, incluir_perfil: bool = False) -> dict:
        dados = {
            "id": self.id,
            "nome": self.nome,
            "email": self.email,
            "tipo": self.tipo,
            "telefone": self.telefone,
            "status": self.status,
            "data_cadastro": iso(self.data_cadastro),
        }
        if incluir_perfil:
            dados["perfil"] = self.perfil.to_dict() if self.perfil else None
            principal = next((e for e in self.enderecos if e.principal), None)
            dados["endereco"] = principal.to_dict() if principal else None
        return dados


class PerfilEmpreendedora(db.Model):
    """Passo 4 do fluxograma: completar perfil (setor, estágio, localização)."""

    __tablename__ = "perfil_empreendedora"

    id = db.Column(db.Integer, primary_key=True)
    id_usuario = db.Column(db.Integer, db.ForeignKey("usuario.id"), nullable=False, unique=True)
    setor = db.Column(db.String(80))
    estagio = db.Column(db.String(40))  # ideia | inicio | crescimento | consolidado
    possui_negocio = db.Column(db.Boolean, nullable=False, default=False)
    nome_negocio = db.Column(db.String(120))
    descricao = db.Column(db.Text)
    especialidades = db.Column(db.String(255))  # usado por mentoras
    atualizado_em = db.Column(db.DateTime, nullable=False, default=agora, onupdate=agora)

    usuario = db.relationship("Usuario", back_populates="perfil")

    @property
    def completo(self) -> bool:
        return bool(self.setor and self.estagio)

    def to_dict(self) -> dict:
        return {
            "setor": self.setor,
            "estagio": self.estagio,
            "possui_negocio": self.possui_negocio,
            "nome_negocio": self.nome_negocio,
            "descricao": self.descricao,
            "especialidades": self.especialidades,
            "completo": self.completo,
        }


class Endereco(db.Model):
    __tablename__ = "endereco"

    id = db.Column(db.Integer, primary_key=True)
    id_usuario = db.Column(db.Integer, db.ForeignKey("usuario.id"), nullable=False, index=True)
    logradouro = db.Column(db.String(200), nullable=False)
    cidade = db.Column(db.String(120), nullable=False)
    estado = db.Column(db.String(2), nullable=False)
    cep = db.Column(db.String(9), nullable=False)
    principal = db.Column(db.Boolean, nullable=False, default=True)

    usuario = db.relationship("Usuario", back_populates="enderecos")

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "logradouro": self.logradouro,
            "cidade": self.cidade,
            "estado": self.estado,
            "cep": self.cep,
            "principal": self.principal,
        }
