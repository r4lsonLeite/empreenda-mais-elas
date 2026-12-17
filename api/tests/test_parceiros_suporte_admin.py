from conftest import RESPOSTAS_BAIXAS, RESPOSTAS_MEDIAS


def ofertas(c):
    return {o["titulo"]: o["elegivel"] for p in c.get("/parceiros").json["parceiros"] for o in p["ofertas"]}


def test_elegibilidade_por_criterios(empreendedora):
    sem_diag = ofertas(empreendedora)
    assert sem_diag["Cursos gratuitos de empreendedorismo"] is True
    assert sem_diag["Microcrédito produtivo orientado"] is False

    empreendedora.put("/perfil", {"setor": "moda", "estagio": "crescimento", "possui_negocio": True})
    empreendedora.post("/aprendizagem/diagnosticos", {"respostas": RESPOSTAS_MEDIAS})
    com_negocio = ofertas(empreendedora)
    assert com_negocio["Microcrédito produtivo orientado"] is True

    empreendedora.post("/aprendizagem/diagnosticos", {"respostas": RESPOSTAS_BAIXAS})
    assert ofertas(empreendedora)["Primeiros passos acompanhados"] is True


def test_interesse_gera_notificacao(empreendedora):
    oferta_id = empreendedora.get("/parceiros").json["parceiros"][0]["ofertas"][0]["id"]
    assert empreendedora.post(f"/parceiros/ofertas/{oferta_id}/interesse").status_code == 200
    notifs = empreendedora.get("/notificacoes").json
    assert any("Conexão com" in n["titulo"] for n in notifs["itens"])
    empreendedora.post("/notificacoes/lidas")
    assert empreendedora.get("/notificacoes").json["nao_lidas"] == 0


def test_chatbot_usa_faq_sem_chave(empreendedora):
    r = empreendedora.post("/suporte/chat", {"mensagem": "Como faço para agendar uma mentoria?"})
    assert r.status_code == 200 and r.json["fonte"] == "faq" and "Mentorias" in r.json["resposta"]


def test_admin_cria_mentora_e_envia_comunicado(admin, novo):
    r = admin.post("/admin/mentoras", {"nome": "Nova Mentora", "email": "nova@mentora.com", "especialidades": "Vendas"})
    assert r.status_code == 201
    m = novo()
    m.login("nova@mentora.com", r.json["senha_temporaria"])
    envio = admin.post("/admin/comunicados", {"destino": "mentora", "titulo": "Reunião", "conteudo": "Encontro na sexta."}).json
    assert envio["enviadas"] >= 4
    assert any(n["titulo"] == "Reunião" for n in m.get("/notificacoes").json["itens"])
    impacto = admin.get("/admin/metricas").json
    assert impacto["usuarias_por_tipo"]["mentora"] >= 4


def test_admin_gerencia_conteudo(admin, empreendedora):
    novo = admin.post("/aprendizagem/conteudos", {"titulo": "Aula nova", "categoria": "digital", "nivel": "iniciante", "corpo": "Texto"}).json
    assert any(c["id"] == novo["id"] for c in empreendedora.get("/aprendizagem/conteudos").json)
    admin.delete(f"/aprendizagem/conteudos/{novo['id']}")
    assert not any(c["id"] == novo["id"] for c in empreendedora.get("/aprendizagem/conteudos").json)
    assert empreendedora.get(f"/aprendizagem/conteudos/{novo['id']}").status_code == 404
