"""Autenticação, autorização por papel e proteções transversais."""
import threading
import time
from collections import defaultdict, deque
from functools import wraps

from flask import current_app, request
from flask_jwt_extended import current_user, verify_jwt_in_request
from flask_jwt_extended.exceptions import CSRFError, JWTExtendedException
from jwt import ExpiredSignatureError, PyJWTError

from .erros import MuitasTentativas, NaoAutenticado, Proibido
from .extensions import db, jwt
from .models import Usuario


@jwt.user_lookup_loader
def _carregar_usuario(_header, payload):
    usuario = db.session.get(Usuario, int(payload["sub"]))
    # Usuária desativada perde o acesso imediatamente, mesmo com token válido.
    return usuario if usuario and usuario.ativo else None


@jwt.user_lookup_error_loader
def _usuario_invalido(_header, _payload):
    return {"message": "Sessão inválida. Entre novamente."}, 401


@jwt.unauthorized_loader
def _sem_token(_motivo):
    return {"message": "Faça login para continuar."}, 401


@jwt.invalid_token_loader
def _token_invalido(_motivo):
    return {"message": "Sessão inválida. Entre novamente."}, 401


@jwt.expired_token_loader
def _token_expirado(_header, _payload):
    return {"message": "Sua sessão expirou. Entre novamente."}, 401


def autenticada(*tipos: str):
    """Exige login e, opcionalmente, um dos tipos de usuário informados."""

    def decorador(fn):
        @wraps(fn)
        def wrapper(*args, **kwargs):
            # As exceções do JWT são convertidas aqui porque o flask-restx não repassa
            # os handlers do Flask-JWT-Extended em produção (resultaria em HTTP 500).
            try:
                verify_jwt_in_request()
            except CSRFError:
                raise Proibido("Falha na verificação de segurança da requisição. Recarregue a página.") from None
            except ExpiredSignatureError:
                raise NaoAutenticado("Sua sessão expirou. Entre novamente.") from None
            except (JWTExtendedException, PyJWTError) as erro:
                mensagem = "Faça login para continuar." if type(erro).__name__ == "NoAuthorizationError" else "Sessão inválida. Entre novamente."
                raise NaoAutenticado(mensagem) from None
            if tipos and current_user.tipo not in tipos:
                raise Proibido("Você não tem permissão para esta ação.")
            return fn(*args, **kwargs)

        return wrapper

    return decorador


def usuario_logado() -> Usuario:
    return current_user


class LimitadorTentativas:
    """Limita tentativas por chave (IP + e-mail) numa janela de tempo. Em memória: suficiente
    para o MVP; em escala horizontal, substituir por Redis."""

    def __init__(self):
        self._eventos = defaultdict(deque)
        self._lock = threading.Lock()

    def verificar(self, chave: str) -> None:
        maximo = current_app.config["LOGIN_MAX_ATTEMPTS"]
        janela = current_app.config["LOGIN_WINDOW_SECONDS"]
        agora = time.monotonic()
        with self._lock:
            fila = self._eventos[chave]
            while fila and agora - fila[0] > janela:
                fila.popleft()
            if len(fila) >= maximo:
                raise MuitasTentativas("Muitas tentativas. Aguarde alguns minutos e tente de novo.")

    def registrar_falha(self, chave: str) -> None:
        with self._lock:
            self._eventos[chave].append(time.monotonic())

    def limpar(self, chave: str) -> None:
        with self._lock:
            self._eventos.pop(chave, None)


limitador_login = LimitadorTentativas()
limitador_chat = LimitadorTentativas()


def ip_cliente() -> str:
    # Atrás de proxy (Vercel), o IP real é o primeiro de X-Forwarded-For.
    encaminhado = request.headers.get("X-Forwarded-For", "")
    return encaminhado.split(",")[0].strip() or request.remote_addr or "desconhecido"


def aplicar_cabecalhos_seguranca(resposta):
    resposta.headers.setdefault("X-Content-Type-Options", "nosniff")
    resposta.headers.setdefault("X-Frame-Options", "DENY")
    resposta.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
    resposta.headers.setdefault("Permissions-Policy", "camera=(), microphone=(), geolocation=()")
    if request.path.startswith("/api/") and not request.path.startswith("/api/v1/docs") and not request.path.startswith("/api/v1/swagger"):
        resposta.headers.setdefault("Cache-Control", "no-store")
        resposta.headers.setdefault("Content-Security-Policy", "default-src 'none'; frame-ancestors 'none'")
    if current_app.config.get("IS_PRODUCTION"):
        resposta.headers.setdefault("Strict-Transport-Security", "max-age=31536000; includeSubDomains")
    return resposta
