"""Acompanhamento por métricas: painel da empreendedora e painel de impacto (admin)."""
from datetime import timedelta

from sqlalchemy import func

from app.extensions import db
from app.models import (AgendaMentora, Anuncio, AvaliacaoMentoria, Diagnostico, Fatura, ItemPedido, MetricaEvento,
                        Mentoria, Pedido, Produto, ProgressoConteudo, Trilha, Usuario)
from app.models.base import agora

from . import aprendizagem_service


def painel_empreendedora(usuario: Usuario) -> dict:
    diagnosticos = Diagnostico.query.filter_by(id_usuario=usuario.id).order_by(Diagnostico.data_aplicacao).all()
    trilha = aprendizagem_service.trilha_ativa(usuario.id) or Trilha.query.filter_by(id_usuario=usuario.id).order_by(Trilha.id.desc()).first()
    resumo_trilha = aprendizagem_service.serializar_trilha(trilha) if trilha else None
    if resumo_trilha:
        resumo_trilha.pop("itens")

    vendas = (
        db.session.query(func.coalesce(func.sum(ItemPedido.preco_unitario * ItemPedido.quantidade), 0), func.count(func.distinct(Pedido.id)))
        .join(Anuncio, ItemPedido.id_anuncio == Anuncio.id).join(Produto).join(Pedido)
        .filter(Produto.id_vendedora == usuario.id, Pedido.status.in_(["pago", "enviado", "entregue"]))
        .one()
    )
    mentorias = Mentoria.query.filter_by(id_empreendedora=usuario.id)
    proxima = (
        Mentoria.query.join(AgendaMentora)
        .filter(Mentoria.id_empreendedora == usuario.id, Mentoria.status.in_(["agendada", "em_andamento"]), AgendaMentora.fim_slot > agora())
        .order_by(AgendaMentora.inicio_slot).first()
    )
    perfil = usuario.perfil
    proximo_passo = (
        {"rotulo": "Completar meu perfil", "link": "/app/perfil"} if not (perfil and perfil.completo)
        else {"rotulo": "Responder ao diagnóstico", "link": "/app/diagnostico"} if not diagnosticos
        else {"rotulo": "Gerar minha trilha", "link": "/app/trilha"} if not trilha
        else {"rotulo": "Continuar minha trilha", "link": "/app/trilha"} if trilha.status == "ativa"
        else {"rotulo": "Refazer o diagnóstico", "link": "/app/diagnostico"}
    )
    return {
        "perfil_completo": bool(perfil and perfil.completo),
        "possui_negocio": bool(perfil and perfil.possui_negocio),
        "proximo_passo": proximo_passo,
        "diagnostico": diagnosticos[-1].to_dict() if diagnosticos else None,
        "evolucao_score": [{"data": d.data_aplicacao.isoformat() + "Z", "score": d.score_inicial} for d in diagnosticos],
        "trilha": resumo_trilha,
        "conteudos_concluidos": ProgressoConteudo.query.filter_by(id_usuario=usuario.id, status="concluido").count(),
        "mentorias_realizadas": mentorias.filter_by(status="concluida").count(),
        "proxima_mentoria": proxima.to_dict() if proxima else None,
        "vendas_total": float(vendas[0]),
        "vendas_pedidos": vendas[1],
        "produtos_ativos": Produto.query.join(Anuncio).filter(Produto.id_vendedora == usuario.id, Anuncio.status == "ativo", Produto.removido.is_(False)).count(),
    }


def _serie_diaria(linhas, quantidade: int) -> list[dict]:
    """Completa com zero os dias sem eventos, para o gráfico mostrar a série contínua."""
    contagem = {str(d): c for d, c in linhas}
    hoje = agora().date()
    dias = [hoje - timedelta(days=i) for i in range(quantidade - 1, -1, -1)]
    return [{"data": d.isoformat(), "eventos": contagem.get(d.isoformat(), 0)} for d in dias]


def painel_impacto() -> dict:
    por_tipo = dict(db.session.query(Usuario.tipo, func.count()).group_by(Usuario.tipo).all())
    por_nivel = dict(db.session.query(Diagnostico.nivel, func.count()).group_by(Diagnostico.nivel).all())
    trilhas = dict(db.session.query(Trilha.status, func.count()).group_by(Trilha.status).all())
    trilhas_tipo = dict(db.session.query(Trilha.tipo, func.count()).group_by(Trilha.tipo).all())
    mentorias = dict(db.session.query(Mentoria.status, func.count()).group_by(Mentoria.status).all())
    nota = db.session.query(func.avg(AvaliacaoMentoria.nota)).scalar()
    gmv = db.session.query(func.coalesce(func.sum(Fatura.valor), 0)).filter(Fatura.status == "paga").scalar()
    pedidos = dict(db.session.query(Pedido.status, func.count()).group_by(Pedido.status).all())
    desde = agora() - timedelta(days=30)
    eventos = dict(
        db.session.query(MetricaEvento.tipo_evento, func.count()).filter(MetricaEvento.data_evento >= desde).group_by(MetricaEvento.tipo_evento).all()
    )
    dias = (
        db.session.query(func.date(MetricaEvento.data_evento), func.count())
        .filter(MetricaEvento.data_evento >= agora() - timedelta(days=14))
        .group_by(func.date(MetricaEvento.data_evento)).order_by(func.date(MetricaEvento.data_evento)).all()
    )
    return {
        "usuarias_por_tipo": por_tipo,
        "diagnosticos_por_nivel": por_nivel,
        "trilhas_por_status": trilhas,
        "trilhas_por_tipo": trilhas_tipo,
        "mentorias_por_status": mentorias,
        "nota_media_mentorias": round(float(nota), 2) if nota is not None else None,
        "volume_vendas": float(gmv),
        "pedidos_por_status": pedidos,
        "eventos_30_dias": eventos,
        "atividade_14_dias": _serie_diaria(dias, 14),
        "anuncios_ativos": Anuncio.query.filter_by(status="ativo").count(),
    }
