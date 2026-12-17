from flask import Blueprint, current_app, request
from flask_restx import Api

from app.erros import ErroAplicacao

api_blueprint = Blueprint("api", __name__, url_prefix="/api/v1")


api = Api(
    api_blueprint,
    title="Empreenda Mais Elas API",
    version="2.0.0",
    description="API REST da plataforma de apoio a mulheres empreendedoras (UFCA – Projeto Integrado).",
    doc="/docs",
)


@api_blueprint.before_request
def _bloquear_docs_em_producao():
    """Swagger (/api/v1/docs) fica ligado em desenvolvimento e desligado em produção (ENABLE_API_DOCS)."""
    if not current_app.config.get("ENABLE_DOCS") and request.path.rstrip("/") in ("/api/v1/docs", "/api/v1/swagger.json"):
        return {"message": "Recurso não encontrado."}, 404
    return None


@api.errorhandler(ErroAplicacao)
def tratar_erro_aplicacao(erro: ErroAplicacao):
    return {"message": erro.mensagem}, erro.status


from . import rotas  # noqa: E402,F401  (registra os namespaces)
