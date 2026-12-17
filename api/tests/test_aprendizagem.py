from conftest import RESPOSTAS_BAIXAS, RESPOSTAS_MEDIAS


def completar_perfil(c, possui_negocio):
    r = c.put("/perfil", {"setor": "alimentacao", "estagio": "inicio" if possui_negocio else "ideia", "possui_negocio": possui_negocio,
                          "endereco": {"logradouro": "Rua A, 10", "cidade": "Lavras da Mangabeira", "estado": "CE", "cep": "63300000"}})
    assert r.status_code == 200, r.json
    assert r.json["usuario"]["perfil"]["completo"]
    assert r.json["usuario"]["endereco"]["cep"] == "63300-000"


def test_diagnostico_e_pre_requisito_da_trilha(empreendedora):
    completar_perfil(empreendedora, False)
    r = empreendedora.post("/aprendizagem/trilha/gerar")
    assert r.status_code == 422 and "diagnóstico" in r.json["message"]


def test_diagnostico_calcula_score_nivel_e_gaps(empreendedora):
    q = empreendedora.get("/aprendizagem/diagnostico/questionario").json
    assert len(q["questoes"]) == 10 and "pontos" not in q["questoes"][0]["opcoes"][0]  # pesos não vazam
    r = empreendedora.post("/aprendizagem/diagnosticos", {"respostas": RESPOSTAS_BAIXAS})
    assert r.status_code == 201
    assert r.json["score"] == 0 and r.json["nivel"] == "iniciante" and len(r.json["gaps"]) == 5
    incompleto = empreendedora.post("/aprendizagem/diagnosticos", {"respostas": {"q1": "a"}})
    assert incompleto.status_code == 400


def test_fluxo_sem_negocio_gera_trilha_inicial_e_conclui(empreendedora):
    completar_perfil(empreendedora, False)
    empreendedora.post("/aprendizagem/diagnosticos", {"respostas": RESPOSTAS_BAIXAS})
    trilha = empreendedora.post("/aprendizagem/trilha/gerar").json["trilha"]
    assert trilha["tipo"] == "inicial"
    assert all(i["conteudo"]["nivel"] == "iniciante" for i in trilha["itens"])
    # Consumir todos os conteúdos obrigatórios conclui a trilha.
    concluiu = False
    for item in trilha["itens"]:
        if item["obrigatorio"]:
            assert empreendedora.get(f"/aprendizagem/conteudos/{item['conteudo']['id']}").json["corpo"]
            r = empreendedora.put(f"/aprendizagem/conteudos/{item['conteudo']['id']}/progresso", {"percentual": 100})
            concluiu = concluiu or r.json["trilha_concluida"]
    assert concluiu
    assert empreendedora.get("/aprendizagem/trilha").json["trilha"]["status"] == "concluida"


def test_fluxo_com_negocio_gera_trilha_acelerada(empreendedora):
    completar_perfil(empreendedora, True)
    empreendedora.post("/aprendizagem/diagnosticos", {"respostas": RESPOSTAS_MEDIAS})
    trilha = empreendedora.post("/aprendizagem/trilha/gerar").json["trilha"]
    assert trilha["tipo"] == "acelerada"
    assert any(i["conteudo"]["nivel"] == "avancado" for i in trilha["itens"])


def test_apenas_uma_trilha_ativa(empreendedora, app):
    from app.models import Trilha

    completar_perfil(empreendedora, True)
    empreendedora.post("/aprendizagem/diagnosticos", {"respostas": RESPOSTAS_MEDIAS})
    empreendedora.post("/aprendizagem/trilha/gerar")
    empreendedora.post("/aprendizagem/trilha/gerar")
    with app.app_context():
        assert Trilha.query.filter_by(status="ativa").count() == 1
        assert Trilha.query.filter_by(status="substituida").count() == 1


def test_progresso_nao_regride(empreendedora):
    empreendedora.put("/aprendizagem/conteudos/1/progresso", {"percentual": 80})
    r = empreendedora.put("/aprendizagem/conteudos/1/progresso", {"percentual": 10})
    assert r.json["progresso"]["percentual"] == 80


def test_painel_de_metricas(empreendedora):
    painel = empreendedora.get("/metricas/minhas").json
    assert painel["proximo_passo"]["link"] == "/app/perfil"
