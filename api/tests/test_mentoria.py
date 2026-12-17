from datetime import datetime, timedelta, timezone


def futuro(horas):
    base = datetime.now(timezone.utc).replace(minute=0, second=0, microsecond=0) + timedelta(days=10)
    return (base + timedelta(hours=horas)).isoformat()


def test_slots_nao_se_sobrepoem(mentora):
    assert mentora.post("/mentorias/agenda", {"inicio": futuro(0), "fim": futuro(1)}).status_code == 201
    r = mentora.post("/mentorias/agenda", {"inicio": futuro(0.5), "fim": futuro(1.5)})
    assert r.status_code == 409
    assert mentora.post("/mentorias/agenda", {"inicio": futuro(1), "fim": futuro(2)}).status_code == 201


def test_ciclo_completo_da_mentoria(mentora, empreendedora, novo):
    slot = mentora.post("/mentorias/agenda", {"inicio": futuro(5), "fim": futuro(6)}).json
    m = empreendedora.post("/mentorias", {"id_agenda": slot["id"], "tema": "Precificação"})
    assert m.status_code == 201 and m.json["link_sala"].startswith("https://meet.jit.si/")
    mid = m.json["id"]

    # O mesmo horário não pode ser reservado duas vezes.
    outra = novo()
    outra.post("/auth/cadastro", {"nome": "Outra Pessoa", "email": "outra@t.com", "senha": "SenhaForte123"}, csrf=False)
    assert outra.post("/mentorias", {"id_agenda": slot["id"], "tema": "X tema"}).status_code == 409
    # Quem não participa não enxerga a mentoria.
    assert outra.post(f"/mentorias/{mid}/cancelar").status_code == 404

    assert empreendedora.post(f"/mentorias/{mid}/avaliacao", {"nota": 5}).status_code == 422  # ainda não concluída
    assert mentora.post(f"/mentorias/{mid}/iniciar").json["status"] == "em_andamento"
    r = mentora.post(f"/mentorias/{mid}/concluir", {"anotacoes": "Revisamos custos e margem.", "proximos_passos": "Montar planilha"})
    assert r.json["status"] == "concluida"
    assert empreendedora.post(f"/mentorias/{mid}/avaliacao", {"nota": 5, "comentario": "Excelente!"}).status_code == 201
    assert empreendedora.post(f"/mentorias/{mid}/avaliacao", {"nota": 4}).status_code == 409
    assert any(a["nota"] == 5 for a in mentora.get("/mentorias/avaliacoes").json)


def test_cancelar_libera_horario(mentora, empreendedora):
    slot = mentora.post("/mentorias/agenda", {"inicio": futuro(8), "fim": futuro(9)}).json
    mid = empreendedora.post("/mentorias", {"id_agenda": slot["id"], "tema": "Marketing"}).json["id"]
    assert empreendedora.post(f"/mentorias/{mid}/cancelar").json["status"] == "cancelada"
    livres = [h["id"] for m in empreendedora.get("/mentorias/mentoras").json for h in m["horarios"]]
    assert slot["id"] in livres
