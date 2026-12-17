from conftest import SENHA


def test_cadastro_login_me_logout(empreendedora, novo):
    me = empreendedora.get("/auth/me")
    assert me.status_code == 200
    assert me.json["usuario"]["tipo"] == "empreendedora"
    assert "senha_hash" not in me.json["usuario"]
    assert empreendedora.post("/auth/logout").status_code == 200
    assert empreendedora.get("/auth/me").status_code == 401


def test_cookie_de_sessao_e_httponly(novo):
    c = novo()
    r = c.post("/auth/cadastro", {"nome": "Bia", "email": "bia@teste.com", "senha": SENHA}, csrf=False)
    cookies = r.headers.getlist("Set-Cookie")
    acesso = next(h for h in cookies if h.startswith("access_token_cookie="))
    assert "HttpOnly" in acesso
    assert "access_token" not in r.json  # o token nunca vai para o JavaScript


def test_nao_permite_autocadastro_como_admin_ou_mentora(novo):
    for tipo in ("admin", "mentora"):
        r = novo().post("/auth/cadastro", {"nome": "Intrusa", "email": f"x{tipo}@t.com", "senha": SENHA, "tipo": tipo}, csrf=False)
        assert r.status_code == 400


def test_email_unico_e_senha_forte(empreendedora, novo):
    r = novo().post("/auth/cadastro", {"nome": "Rita 2", "email": "RITA@teste.com", "senha": SENHA}, csrf=False)
    assert r.status_code == 409
    r = novo().post("/auth/cadastro", {"nome": "Fraca", "email": "fraca@t.com", "senha": "123"}, csrf=False)
    assert r.status_code == 400


def test_login_errado_mensagem_generica_e_limite(novo):
    c = novo()
    r1 = c.post("/auth/login", {"email": "naoexiste@t.com", "senha": "x"}, csrf=False)
    assert r1.status_code == 401 and r1.json["message"] == "E-mail ou senha incorretos."
    for _ in range(5):
        c.post("/auth/login", {"email": "alvo@t.com", "senha": "errada"}, csrf=False)
    assert c.post("/auth/login", {"email": "alvo@t.com", "senha": "errada"}, csrf=False).status_code == 429


def test_csrf_obrigatorio_em_requisicoes_que_alteram_dados(empreendedora):
    r = empreendedora.http.put("/api/v1/perfil", json={"setor": "moda"})  # sem cabeçalho X-CSRF-TOKEN
    assert r.status_code == 403
    assert empreendedora.put("/perfil", {"setor": "moda"}).status_code == 200


def test_autorizacao_por_papel(empreendedora, cliente):
    assert empreendedora.get("/admin/usuarias").status_code == 403
    assert cliente.post("/marketplace/loja/produtos", {"titulo": "X"}).status_code == 403  # só empreendedora publica
    assert cliente.get("/aprendizagem/trilha").status_code == 403


def test_usuaria_desativada_perde_acesso(admin, empreendedora):
    uid = empreendedora.get("/auth/me").json["usuario"]["id"]
    assert admin.put(f"/admin/usuarias/{uid}/status", {"status": "inativo"}).status_code == 200
    assert empreendedora.get("/auth/me").status_code == 401


def test_cabecalhos_de_seguranca(novo):
    r = novo().get("/saude")
    assert r.headers["X-Content-Type-Options"] == "nosniff"
    assert r.headers["X-Frame-Options"] == "DENY"
    assert r.headers["Cache-Control"] == "no-store"


def test_erros_de_sessao_viram_401_mesmo_sem_propagar_excecoes(app, empreendedora, novo):
    """Em produção o Flask não propaga exceções; o JWT ausente deve virar 401, não 500."""
    app.config["PROPAGATE_EXCEPTIONS"] = False
    r = novo().get("/auth/me")
    assert r.status_code == 401
    assert r.json["message"] == "Faça login para continuar."
    r = empreendedora.http.put("/api/v1/perfil", json={"setor": "moda"})  # sem CSRF
    assert r.status_code == 403
    empreendedora.http.set_cookie("access_token_cookie", "token.invalido.qualquer", path="/api/")
    assert empreendedora.get("/auth/me").status_code == 401


def test_recusa_chave_que_ja_vazou_no_historico(monkeypatch):
    import pytest

    from app import config

    monkeypatch.setenv("SECRET_KEY", "dev-secret-key-empreenda-mais-elas-" + "2026")
    with pytest.raises(RuntimeError, match="já foi publicado"):
        config._secret("SECRET_KEY")
