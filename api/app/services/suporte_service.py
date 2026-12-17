"""Notificações (UC Enviar Notificação) e métricas de impacto (MetricaEvento)."""
from app.extensions import db
from app.models import MetricaEvento, Notificacao, Usuario

CANAIS = ("app", "email", "whatsapp")


def notificar(id_usuario: int, titulo: str, conteudo: str, *, canal: str = "app", link: str | None = None) -> Notificacao:
    """Registra a notificação com canal, conteúdo e status de envio (regra de auditoria do DER).

    O canal "app" é entregue na própria plataforma. E-mail e WhatsApp exigem um provedor
    externo; enquanto nenhum estiver configurado o envio é registrado como "simulada"."""
    status = "enviada" if canal == "app" else "simulada"
    notificacao = Notificacao(id_usuario=id_usuario, canal=canal, titulo=titulo, conteudo=conteudo, link=link, status_envio=status)
    db.session.add(notificacao)
    return notificacao


def registrar_evento(id_usuario: int | None, tipo_evento: str, referencia_id=None) -> None:
    db.session.add(
        MetricaEvento(id_usuario=id_usuario, tipo_evento=tipo_evento, referencia_id=str(referencia_id) if referencia_id is not None else None)
    )


def listar_notificacoes(usuario: Usuario, limite: int = 50) -> dict:
    itens = (
        Notificacao.query.filter_by(id_usuario=usuario.id, canal="app")
        .order_by(Notificacao.data_envio.desc(), Notificacao.id.desc())
        .limit(limite)
        .all()
    )
    nao_lidas = Notificacao.query.filter_by(id_usuario=usuario.id, canal="app", lida=False).count()
    return {"itens": [n.to_dict() for n in itens], "nao_lidas": nao_lidas}


def marcar_lida(usuario: Usuario, id_notificacao: int | None = None) -> None:
    consulta = Notificacao.query.filter_by(id_usuario=usuario.id, lida=False)
    if id_notificacao is not None:
        consulta = consulta.filter_by(id=id_notificacao)
    consulta.update({"lida": True})
    db.session.commit()
