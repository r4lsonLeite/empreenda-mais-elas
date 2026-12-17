"""Configuração da aplicação.

Nenhum segredo fica no código: SECRET_KEY, JWT_SECRET_KEY, senhas e chaves de API
vêm sempre de variáveis de ambiente (arquivo .env local, nunca versionado, ou
painel do provedor de hospedagem). Em produção, a ausência delas impede a subida.
"""
import hashlib
import os
import secrets
import tempfile
from datetime import timedelta

from dotenv import load_dotenv

load_dotenv()


def _bool(name: str, default: bool = False) -> bool:
    return os.getenv(name, str(default)).strip().lower() in {"1", "true", "yes", "sim"}


IS_VERCEL = os.getenv("VERCEL") == "1"
IS_PRODUCTION = os.getenv("APP_ENV", "production" if IS_VERCEL else "development") == "production"


# SHA-256 de chaves que já estiveram fixas no código (e seguem visíveis no histórico do Git).
# Guardamos só o hash para não republicar os valores; se alguém reutilizá-los, a API recusa.
_SEGREDOS_VAZADOS = {
    "b6ad534b62a2d0067022359926ea63fdfe67b1cfb9f0c1d46a28bdfc865a165e",
    "72b33741e2ff2ec8e5fd9ce57716f7eeadfef47fc437930e2320d13627f9ac84",
}


def _secret(name: str) -> str:
    value = os.getenv(name, "").strip()
    if value:
        if hashlib.sha256(value.encode()).hexdigest() in _SEGREDOS_VAZADOS:
            raise RuntimeError(f"{name} usa um valor que já foi publicado no repositório. Gere uma chave nova.")
        if IS_PRODUCTION and len(value) < 32:
            raise RuntimeError(f"{name} deve ter pelo menos 32 caracteres em produção.")
        return value
    if IS_PRODUCTION:
        raise RuntimeError(
            f"A variável de ambiente {name} é obrigatória em produção. "
            "Gere uma com: python -c \"import secrets; print(secrets.token_urlsafe(48))\""
        )
    # Desenvolvimento: chave aleatória por execução (sessões expiram ao reiniciar).
    return secrets.token_urlsafe(48)


def _database_uri() -> str:
    url = os.getenv("DATABASE_URL", "").strip()
    if url:
        # Provedores como Neon/Heroku usam o prefixo antigo "postgres://".
        return url.replace("postgres://", "postgresql://", 1)
    base = tempfile.gettempdir() if IS_VERCEL else os.path.dirname(os.path.dirname(__file__))
    return f"sqlite:///{os.path.join(base, 'empreenda_mais_elas.db')}"


class Config:
    TESTING = False
    IS_PRODUCTION = IS_PRODUCTION
    SECRET_KEY = None  # preenchido em load()
    JWT_SECRET_KEY = None

    SQLALCHEMY_DATABASE_URI = None
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    SQLALCHEMY_ENGINE_OPTIONS = {"pool_pre_ping": True}

    # JWT em cookie httpOnly (inacessível a JavaScript) + proteção CSRF (double submit).
    JWT_TOKEN_LOCATION = ["cookies"]
    JWT_COOKIE_SECURE = IS_PRODUCTION
    JWT_COOKIE_SAMESITE = "Lax"
    JWT_COOKIE_CSRF_PROTECT = True
    JWT_ACCESS_TOKEN_EXPIRES = timedelta(hours=int(os.getenv("JWT_EXPIRES_HOURS", "8")))
    JWT_ACCESS_COOKIE_PATH = "/api/"
    JWT_ACCESS_CSRF_COOKIE_PATH = "/"

    MAX_CONTENT_LENGTH = 1 * 1024 * 1024  # 1 MB por requisição
    RESTX_MASK_SWAGGER = False
    RESTX_ERROR_404_HELP = False
    ENABLE_DOCS = _bool("ENABLE_API_DOCS", not IS_PRODUCTION)

    # Dados iniciais
    ADMIN_NAME = os.getenv("ADMIN_NAME", "Administradora")
    ADMIN_EMAIL = os.getenv("ADMIN_EMAIL", "").strip().lower()
    ADMIN_PASSWORD = os.getenv("ADMIN_PASSWORD", "")
    SEED_DEMO = _bool("SEED_DEMO", False)
    DEMO_PASSWORD = os.getenv("DEMO_PASSWORD", "")

    # Chatbot (opcional): a chave fica SOMENTE no servidor.
    ANTHROPIC_API_KEY = os.getenv("ANTHROPIC_API_KEY", "")
    CHATBOT_MODEL = os.getenv("CHATBOT_MODEL", "claude-opus-5-5")

    LOGIN_MAX_ATTEMPTS = int(os.getenv("LOGIN_MAX_ATTEMPTS", "5"))
    LOGIN_WINDOW_SECONDS = int(os.getenv("LOGIN_WINDOW_SECONDS", "300"))

    @classmethod
    def load(cls) -> "type[Config]":
        cls.SECRET_KEY = _secret("SECRET_KEY")
        cls.JWT_SECRET_KEY = _secret("JWT_SECRET_KEY")
        cls.SQLALCHEMY_DATABASE_URI = _database_uri()
        return cls


class TestConfig(Config):
    TESTING = True
    IS_PRODUCTION = False
    SECRET_KEY = "test-secret-key-only-for-pytest-000000000"
    JWT_SECRET_KEY = "test-jwt-secret-key-only-for-pytest-0000"
    SQLALCHEMY_DATABASE_URI = "sqlite://"
    JWT_COOKIE_SECURE = False
    ADMIN_EMAIL = "admin@teste.local"
    ADMIN_PASSWORD = "SenhaAdmin#2026"
    SEED_DEMO = True
    DEMO_PASSWORD = "SenhaDemo#2026"
    ANTHROPIC_API_KEY = ""
    LOGIN_MAX_ATTEMPTS = 5

    @classmethod
    def load(cls):
        return cls
