CARTAO_OK = {"numero": "4242 4242 4242 4242", "nome": "Pedro Cliente", "validade": "12/39", "cvv": "123"}
CARTAO_RECUSADO = {**CARTAO_OK, "numero": "4000 0000 0000 0002"}


def criar_produto(c, estoque=2, preco="20.00"):
    r = c.post("/marketplace/loja/produtos", {"titulo": "Cocada caseira", "preco": preco, "estoque": estoque, "categoria": "alimentacao"})
    assert r.status_code == 201, r.json
    return r.json


def test_anuncio_ativo_exige_estoque(empreendedora):
    p = criar_produto(empreendedora, estoque=0)
    assert empreendedora.post(f"/marketplace/loja/produtos/{p['id']}/publicar").status_code == 422


def test_compra_completa_com_cartao_e_preco_capturado(empreendedora, cliente):
    p = criar_produto(empreendedora, estoque=2)
    anuncio = empreendedora.post(f"/marketplace/loja/produtos/{p['id']}/publicar").json["anuncio"]
    assert any(a["id"] == anuncio["id"] for a in cliente.get("/marketplace/anuncios?q=cocada").json)

    pedido = cliente.post("/marketplace/pedidos", {"itens": [{"id_anuncio": anuncio["id"], "quantidade": 2}]}).json
    assert pedido["valor_total"] == 40.0 and pedido["fatura"]["status"] == "aberta"
    # Estoque reservado -> anúncio esgotado e fora da vitrine.
    assert not any(a["id"] == anuncio["id"] for a in cliente.get("/marketplace/anuncios").json)

    # Mudar o preço depois não altera o item já comprado.
    empreendedora.put(f"/marketplace/loja/produtos/{p['id']}", {"titulo": "Cocada caseira", "preco": "99.00", "estoque": 0, "categoria": "alimentacao"})
    assert cliente.get(f"/marketplace/pedidos/{pedido['id']}").json["itens"][0]["preco_unitario"] == 20.0

    recusado = cliente.post(f"/marketplace/pedidos/{pedido['id']}/pagamentos", {"meio": "cartao", "cartao": CARTAO_RECUSADO})
    assert recusado.json["status"] == "recusado"
    pago = cliente.post(f"/marketplace/pedidos/{pedido['id']}/pagamentos", {"meio": "cartao", "cartao": CARTAO_OK})
    assert pago.json["status"] == "aprovado" and pago.json["detalhe"].startswith("Cartão final 4242")
    detalhe = cliente.get(f"/marketplace/pedidos/{pedido['id']}").json
    assert detalhe["status"] == "pago" and len(detalhe["fatura"]["pagamentos"]) == 2  # 1 fatura : N pagamentos

    vendas = empreendedora.get("/marketplace/loja/vendas").json
    assert vendas[0]["id"] == pedido["id"]
    assert empreendedora.post(f"/marketplace/loja/vendas/{pedido['id']}/status", {"status": "entregue"}).status_code == 422
    assert empreendedora.post(f"/marketplace/loja/vendas/{pedido['id']}/status", {"status": "enviado"}).status_code == 200


def test_pix_sandbox(empreendedora, cliente):
    p = criar_produto(empreendedora)
    anuncio = empreendedora.post(f"/marketplace/loja/produtos/{p['id']}/publicar").json["anuncio"]
    pedido = cliente.post("/marketplace/pedidos", {"itens": [{"id_anuncio": anuncio["id"], "quantidade": 1}], "modalidade_entrega": "entrega",
                                                   "endereco": {"logradouro": "Rua B, 5", "cidade": "Lavras da Mangabeira", "estado": "CE", "cep": "63300-000"}}).json
    assert pedido["valor_total"] == 30.0  # 20 + frete 10
    pix = cliente.post(f"/marketplace/pedidos/{pedido['id']}/pagamentos", {"meio": "pix"}).json
    assert pix["status"] == "pendente" and pix["pix_copia_e_cola"]
    assert cliente.post(f"/marketplace/pagamentos/{pix['id']}/confirmar-pix").json["status"] == "aprovado"


def test_nao_compra_o_proprio_produto_nem_pedido_alheio(empreendedora, cliente, novo):
    p = criar_produto(empreendedora)
    anuncio = empreendedora.post(f"/marketplace/loja/produtos/{p['id']}/publicar").json["anuncio"]
    assert empreendedora.post("/marketplace/pedidos", {"itens": [{"id_anuncio": anuncio["id"], "quantidade": 1}]}).status_code == 422
    pedido = cliente.post("/marketplace/pedidos", {"itens": [{"id_anuncio": anuncio["id"], "quantidade": 1}]}).json
    curiosa = novo()
    curiosa.post("/auth/cadastro", {"nome": "Curiosa", "email": "curiosa@t.com", "senha": "SenhaForte123", "tipo": "cliente"}, csrf=False)
    assert curiosa.get(f"/marketplace/pedidos/{pedido['id']}").status_code == 404
    assert curiosa.post(f"/marketplace/pedidos/{pedido['id']}/pagamentos", {"meio": "pix"}).status_code == 404


def test_cancelar_pedido_devolve_estoque(empreendedora, cliente):
    p = criar_produto(empreendedora, estoque=1)
    anuncio = empreendedora.post(f"/marketplace/loja/produtos/{p['id']}/publicar").json["anuncio"]
    pedido = cliente.post("/marketplace/pedidos", {"itens": [{"id_anuncio": anuncio["id"], "quantidade": 1}]}).json
    assert cliente.post("/marketplace/pedidos", {"itens": [{"id_anuncio": anuncio["id"], "quantidade": 1}]}).status_code == 422
    cliente.post(f"/marketplace/pedidos/{pedido['id']}/cancelar")
    produto = empreendedora.get("/marketplace/loja/produtos").json[0]
    assert produto["estoque"] == 1 and produto["anuncio"]["status"] == "ativo"


def test_vendedora_nao_edita_produto_de_outra(empreendedora, novo, app):
    from app.models import Produto

    with app.app_context():
        alheio = Produto.query.first().id  # produto da demo, de outra vendedora
    assert empreendedora.put(f"/marketplace/loja/produtos/{alheio}", {"titulo": "Hack", "preco": "1", "estoque": 1, "categoria": "outros"}).status_code == 404
