import pytest

from app import create_app
from app.config import TestConfig
from app.extensions import db
from app.security import limitador_chat, limitador_login

SENHA = "SenhaForte123"
DEMO = TestConfig.DEMO_PASSWORD


class Cliente:
    """Cliente HTTP que se comporta como o navegador: guarda cookies e envia o token CSRF."""

    def __init__(self, app):
        self.http = app.test_client()

    def _csrf(self):
        cookie = self.http.get_cookie("csrf_access_token")
        return {"X-CSRF-TOKEN": cookie.value} if cookie else {}

    def get(self, url, **kw):
        return self.http.get(f"/api/v1{url}", **kw)

    def post(self, url, json=None, csrf=True):
        return self.http.post(f"/api/v1{url}", json=json or {}, headers=self._csrf() if csrf else {})

    def put(self, url, json=None):
        return self.http.put(f"/api/v1{url}", json=json or {}, headers=self._csrf())

    def delete(self, url):
        return self.http.delete(f"/api/v1{url}", headers=self._csrf())

    def login(self, email, senha):
        r = self.post("/auth/login", {"email": email, "senha": senha}, csrf=False)
        assert r.status_code == 200, r.json
        return r.json["usuario"]


@pytest.fixture()
def app():
    limitador_login._eventos.clear()
    limitador_chat._eventos.clear()
    app = create_app(TestConfig)
    yield app
    with app.app_context():
        db.session.remove()
        db.drop_all()


@pytest.fixture()
def novo(app):
    return lambda: Cliente(app)


@pytest.fixture()
def empreendedora(novo):
    c = novo()
    r = c.post("/auth/cadastro", {"nome": "Rita Teste", "email": "rita@teste.com", "senha": SENHA, "tipo": "empreendedora"}, csrf=False)
    assert r.status_code == 201, r.json
    return c


@pytest.fixture()
def admin(novo):
    c = novo()
    c.login(TestConfig.ADMIN_EMAIL, TestConfig.ADMIN_PASSWORD)
    return c


@pytest.fixture()
def mentora(novo):
    c = novo()
    c.login("ana.mentora@demo.empreendamaiselas.app", DEMO)
    return c


@pytest.fixture()
def cliente(novo):
    c = novo()
    c.login("cliente@demo.empreendamaiselas.app", DEMO)
    return c


RESPOSTAS_BAIXAS = {f"q{i}": "a" for i in range(1, 11)}
RESPOSTAS_MEDIAS = {f"q{i}": ("c" if i % 2 else "b") for i in range(1, 11)}
