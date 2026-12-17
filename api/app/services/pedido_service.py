"""UCs Realizar Pedido e Pagar Pedido (gateway de pagamento em modo sandbox)."""
import secrets
from collections import OrderedDict
from datetime import timedelta
from decimal import Decimal

from app import validacao as v
from app.erros import ErroValidacao, NaoEncontrado, Proibido, RegraNegocio
from app.extensions import db
from app.models import Anuncio, Fatura, ItemPedido, Pagamento, Pedido, Produto, Usuario
from app.models.base import agora

from . import perfil_service, suporte_service

FRETE_ENTREGA = Decimal("10.00")
MAX_ITENS = 30


def criar_pedido(cliente: Usuario, dados: dict) -> Pedido:
    dados = v.corpo(dados)
    itens = dados.get("itens")
    if not isinstance(itens, list) or not itens:
        raise ErroValidacao("O carrinho está vazio.")
    if len(itens) > MAX_ITENS:
        raise ErroValidacao(f"Máximo de {MAX_ITENS} itens por pedido.")

    quantidades: "OrderedDict[int, int]" = OrderedDict()
    for item in itens:
        item = v.corpo(item)
        id_anuncio = v.inteiro(item, "id_anuncio", "o anúncio", minimo=1)
        quantidades[id_anuncio] = quantidades.get(id_anuncio, 0) + v.inteiro(item, "quantidade", "a quantidade", minimo=1, maximo=99)

    modalidade = v.escolha(dados, "modalidade_entrega", "a forma de entrega", ("retirada", "entrega"), obrigatorio=False, padrao="retirada")
    endereco_texto = None
    if modalidade == "entrega":
        end = v.endereco(dados.get("endereco"))
        endereco_texto = f"{end['logradouro']}, {end['cidade']}/{end['estado']} — CEP {end['cep']}"
        if dados.get("salvar_endereco") is True:
            perfil_service.definir_endereco_principal(cliente, end)

    pedido = Pedido(id_cliente=cliente.id, modalidade_entrega=modalidade, endereco_entrega=endereco_texto,
                    valor_frete=FRETE_ENTREGA if modalidade == "entrega" else Decimal("0"), valor_total=Decimal("0"))
    subtotal = Decimal("0")
    for id_anuncio, quantidade in quantidades.items():
        anuncio = db.session.get(Anuncio, id_anuncio)
        if not anuncio or anuncio.status != "ativo" or anuncio.produto.removido:
            raise RegraNegocio("Um dos itens do carrinho não está mais disponível.")
        produto: Produto = anuncio.produto
        if produto.id_vendedora == cliente.id:
            raise RegraNegocio("Você não pode comprar o seu próprio produto.")
        if produto.estoque < quantidade:
            raise RegraNegocio(f"Estoque insuficiente para “{produto.titulo}” (disponível: {produto.estoque}).")
        # Reserva o estoque e captura o preço vigente no momento da compra.
        produto.estoque -= quantidade
        if produto.estoque == 0:
            anuncio.status = "esgotado"
        pedido.itens.append(ItemPedido(id_anuncio=anuncio.id, quantidade=quantidade, preco_unitario=produto.preco))
        subtotal += produto.preco * quantidade

    pedido.valor_total = subtotal + pedido.valor_frete
    # Regra: cada pedido possui uma única fatura.
    pedido.fatura = Fatura(valor=pedido.valor_total, vencimento=agora() + timedelta(days=3))
    db.session.add(pedido)
    db.session.flush()
    suporte_service.registrar_evento(cliente.id, "pedido_criado", pedido.id)
    suporte_service.notificar(cliente.id, f"Pedido #{pedido.id} criado", "Conclua o pagamento por PIX ou cartão para confirmar.", link=f"/app/pedidos/{pedido.id}")
    db.session.commit()
    return pedido


def _pedido_do_cliente(cliente: Usuario, id_pedido: int) -> Pedido:
    pedido = db.session.get(Pedido, id_pedido)
    if not pedido or (pedido.id_cliente != cliente.id and cliente.tipo != "admin"):
        raise NaoEncontrado("Pedido não encontrado.")
    return pedido


def meus_pedidos(cliente: Usuario) -> list[dict]:
    return [p.to_dict() for p in Pedido.query.filter_by(id_cliente=cliente.id).order_by(Pedido.id.desc()).all()]


def detalhe(usuario: Usuario, id_pedido: int) -> dict:
    pedido = db.session.get(Pedido, id_pedido)
    vende_no_pedido = pedido and any(i.anuncio.produto.id_vendedora == usuario.id for i in pedido.itens)
    if not pedido or not (pedido.id_cliente == usuario.id or usuario.tipo == "admin" or vende_no_pedido):
        raise NaoEncontrado("Pedido não encontrado.")
    return pedido.to_dict()


def _devolver_estoque(pedido: Pedido) -> None:
    for item in pedido.itens:
        produto = item.anuncio.produto
        produto.estoque += item.quantidade
        if item.anuncio.status == "esgotado" and not produto.removido:
            item.anuncio.status = "ativo"


def cancelar(cliente: Usuario, id_pedido: int) -> Pedido:
    pedido = _pedido_do_cliente(cliente, id_pedido)
    if pedido.status != "aguardando_pagamento":
        raise RegraNegocio("Só é possível cancelar pedidos que ainda não foram pagos.")
    pedido.status = "cancelado"
    pedido.fatura.status = "cancelada"
    for pagamento in pedido.fatura.pagamentos:
        if pagamento.status == "pendente":
            pagamento.status = "expirado"
    _devolver_estoque(pedido)
    db.session.commit()
    return pedido


# ---------------------------------------------------------------- pagamentos

def _luhn_valido(numero: str) -> bool:
    soma, alternar = 0, False
    for digito in reversed(numero):
        d = int(digito)
        if alternar:
            d = d * 2 - 9 if d > 4 else d * 2
        soma += d
        alternar = not alternar
    return soma % 10 == 0


def _validar_cartao(dados) -> str:
    """Valida o cartão e devolve apenas os 4 últimos dígitos. O número completo e o CVV
    nunca são gravados nem registrados em log."""
    dados = v.corpo(dados)
    numero = "".join(ch for ch in str(dados.get("numero", "")) if ch.isdigit())
    if not 13 <= len(numero) <= 19 or not _luhn_valido(numero):
        raise ErroValidacao("Número do cartão inválido.")
    v.texto(dados, "nome", "o nome impresso no cartão", minimo=3, maximo=80)
    validade = str(dados.get("validade", "")).strip()
    try:
        mes, ano = validade.split("/")
        mes, ano = int(mes), 2000 + int(ano[-2:])
    except ValueError:
        raise ErroValidacao("Validade inválida (use MM/AA).") from None
    hoje = agora()
    if not 1 <= mes <= 12 or (ano, mes) < (hoje.year, hoje.month):
        raise ErroValidacao("Cartão vencido ou validade inválida.")
    cvv = str(dados.get("cvv", ""))
    if not cvv.isdigit() or len(cvv) not in (3, 4):
        raise ErroValidacao("CVV inválido.")
    return numero


def pagar(cliente: Usuario, id_pedido: int, dados: dict) -> Pagamento:
    dados = v.corpo(dados)
    pedido = _pedido_do_cliente(cliente, id_pedido)
    if pedido.id_cliente != cliente.id:
        raise Proibido("Apenas quem fez o pedido pode pagá-lo.")
    fatura = pedido.fatura
    if pedido.status != "aguardando_pagamento" or fatura.status != "aberta":
        raise RegraNegocio("Este pedido não está aguardando pagamento.")
    if fatura.vencimento < agora():
        raise RegraNegocio("A fatura venceu. Cancele e faça um novo pedido.")
    meio = v.escolha(dados, "meio", "a forma de pagamento", ("pix", "cartao"))

    pendente = next((p for p in fatura.pagamentos if p.status == "pendente"), None)
    if pendente and meio == "pix" and pendente.meio == "pix":
        return pendente  # reutiliza o QR Code já gerado
    if pendente:
        pendente.status = "expirado"

    transacao = f"SANDBOX-{secrets.token_hex(8).upper()}"
    pagamento = Pagamento(meio=meio, valor=fatura.valor, transacao_gateway=transacao)
    fatura.pagamentos.append(pagamento)
    if meio == "pix":
        pagamento.status = "pendente"
        pagamento.detalhe = "PIX (sandbox) — aguardando confirmação"
        pagamento.pix_copia_e_cola = (
            "00020126580014BR.GOV.BCB.PIX0136empreendamaiselas-sandbox-nao-pague"
            f"52040000530398654{len(f'{fatura.valor:.2f}'):02d}{fatura.valor:.2f}5802BR"
            f"5920EMPREENDA MAIS ELAS6009LAVRAS MA62{len(transacao) + 4:02d}05{len(transacao):02d}{transacao}6304ABCD"
        )
        db.session.add(pagamento)
        db.session.commit()
        return pagamento

    numero = _validar_cartao(dados.get("cartao"))
    pagamento.detalhe = f"Cartão final {numero[-4:]}"
    db.session.add(pagamento)
    # Sandbox: o cartão de teste 4000 0000 0000 0002 simula recusa; os demais válidos são aprovados.
    if numero.endswith("0002"):
        pagamento.status = "recusado"
        pagamento.detalhe += " — recusado pelo emissor (sandbox)"
        db.session.commit()
        return pagamento
    _aprovar(pagamento)
    db.session.commit()
    return pagamento


def confirmar_pix(cliente: Usuario, id_pagamento: int) -> Pagamento:
    """No ambiente real, o gateway avisa o backend por webhook. No sandbox, a própria
    compradora simula a confirmação para demonstrar o fluxo completo."""
    pagamento = db.session.get(Pagamento, id_pagamento)
    if not pagamento or pagamento.fatura.pedido.id_cliente != cliente.id:
        raise NaoEncontrado("Pagamento não encontrado.")
    if pagamento.meio != "pix" or pagamento.status != "pendente":
        raise RegraNegocio("Este pagamento não está aguardando confirmação.")
    _aprovar(pagamento)
    db.session.commit()
    return pagamento


def _aprovar(pagamento: Pagamento) -> None:
    pagamento.status = "aprovado"
    pagamento.data_pagto = agora()
    fatura = pagamento.fatura
    fatura.status = "paga"
    pedido = fatura.pedido
    pedido.status = "pago"
    suporte_service.registrar_evento(pedido.id_cliente, "pedido_pago", pedido.id)
    suporte_service.notificar(pedido.id_cliente, f"Pagamento do pedido #{pedido.id} aprovado", "A vendedora já foi avisada para preparar o seu pedido.", link=f"/app/pedidos/{pedido.id}")
    suporte_service.notificar(pedido.id_cliente, "Pagamento aprovado", f"Recibo do pedido #{pedido.id}: R$ {fatura.valor:.2f}.", canal="email")
    vendedoras = {i.anuncio.produto.id_vendedora for i in pedido.itens}
    for id_vendedora in vendedoras:
        suporte_service.registrar_evento(id_vendedora, "venda_realizada", pedido.id)
        suporte_service.notificar(id_vendedora, "Você fez uma venda! 🎉", f"Pedido #{pedido.id} foi pago. Prepare o envio.", link="/app/loja")


def vendas(vendedora: Usuario) -> list[dict]:
    itens = (
        ItemPedido.query.join(Anuncio).join(Produto).join(Pedido)
        .filter(Produto.id_vendedora == vendedora.id, Pedido.status != "cancelado")
        .order_by(Pedido.id.desc())
        .all()
    )
    por_pedido: "OrderedDict[int, dict]" = OrderedDict()
    for item in itens:
        pedido = item.pedido
        registro = por_pedido.setdefault(pedido.id, {
            "id": pedido.id, "status": pedido.status, "data_criacao": pedido.data_criacao.isoformat() + "Z",
            "cliente": pedido.cliente.nome, "modalidade_entrega": pedido.modalidade_entrega,
            "endereco_entrega": pedido.endereco_entrega if pedido.status != "aguardando_pagamento" else None,
            "itens": [], "total_vendedora": 0.0,
        })
        registro["itens"].append(item.to_dict())
        registro["total_vendedora"] += float(item.preco_unitario * item.quantidade)
    return list(por_pedido.values())


def atualizar_status_venda(vendedora: Usuario, id_pedido: int, dados: dict) -> Pedido:
    dados = v.corpo(dados)
    novo = v.escolha(dados, "status", "o status", ("enviado", "entregue"))
    pedido = db.session.get(Pedido, id_pedido)
    if not pedido or not any(i.anuncio.produto.id_vendedora == vendedora.id for i in pedido.itens):
        raise NaoEncontrado("Pedido não encontrado.")
    transicoes = {"pago": "enviado", "enviado": "entregue"}
    if transicoes.get(pedido.status) != novo:
        raise RegraNegocio(f"Não é possível mudar de “{pedido.status}” para “{novo}”.")
    pedido.status = novo
    textos = {"enviado": "saiu para entrega / está pronto para retirada", "entregue": "foi entregue. Obrigada por apoiar negócios de mulheres!"}
    suporte_service.notificar(pedido.id_cliente, f"Pedido #{pedido.id} atualizado", f"Seu pedido {textos[novo]}", link=f"/app/pedidos/{pedido.id}")
    db.session.commit()
    return pedido
