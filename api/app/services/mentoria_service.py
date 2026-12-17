"""UCs Agendar Mentoria, Realizar Mentoria (Sessão) e Avaliar Mentoria."""
import secrets
from datetime import timedelta


from app import validacao as v
from app.erros import Conflito, NaoEncontrado, Proibido, RegraNegocio
from app.extensions import db
from app.models import AgendaMentora, AvaliacaoMentoria, Mentoria, Usuario
from app.models.base import agora

from . import suporte_service


def listar_mentoras() -> list[dict]:
    mentoras = Usuario.query.filter_by(tipo="mentora", status="ativo").order_by(Usuario.nome).all()
    resultado = []
    for mentora in mentoras:
        livres = (
            AgendaMentora.query.filter(AgendaMentora.id_mentora == mentora.id, AgendaMentora.disponivel.is_(True), AgendaMentora.inicio_slot > agora())
            .order_by(AgendaMentora.inicio_slot)
            .all()
        )
        notas = [
            m.avaliacao.nota
            for m in Mentoria.query.join(AgendaMentora).filter(AgendaMentora.id_mentora == mentora.id, Mentoria.status == "concluida").all()
            if m.avaliacao
        ]
        resultado.append({
            "id": mentora.id,
            "nome": mentora.nome,
            "especialidades": mentora.perfil.especialidades if mentora.perfil else None,
            "descricao": mentora.perfil.descricao if mentora.perfil else None,
            "nota_media": round(sum(notas) / len(notas), 1) if notas else None,
            "avaliacoes": len(notas),
            "horarios": [s.to_dict() for s in livres],
        })
    return resultado


def criar_horario(mentora: Usuario, dados: dict) -> AgendaMentora:
    dados = v.corpo(dados)
    inicio = v.data_hora(dados, "inicio", "o início")
    fim = v.data_hora(dados, "fim", "o fim")
    if inicio <= agora():
        raise RegraNegocio("O horário precisa estar no futuro.")
    if not timedelta(minutes=15) <= fim - inicio <= timedelta(hours=3):
        raise RegraNegocio("A sessão deve durar entre 15 minutos e 3 horas.")
    # Regra: slots da mesma mentora não podem se sobrepor.
    sobreposto = AgendaMentora.query.filter(
        AgendaMentora.id_mentora == mentora.id, AgendaMentora.inicio_slot < fim, AgendaMentora.fim_slot > inicio
    ).first()
    if sobreposto:
        raise Conflito("Este horário se sobrepõe a outro já cadastrado na sua agenda.")
    slot = AgendaMentora(id_mentora=mentora.id, inicio_slot=inicio, fim_slot=fim)
    db.session.add(slot)
    db.session.commit()
    return slot


def minha_agenda(mentora: Usuario) -> list[dict]:
    slots = AgendaMentora.query.filter(AgendaMentora.id_mentora == mentora.id, AgendaMentora.fim_slot > agora() - timedelta(days=1)).order_by(AgendaMentora.inicio_slot).all()
    return [s.to_dict() for s in slots]


def remover_horario(mentora: Usuario, id_slot: int) -> None:
    slot = AgendaMentora.query.filter_by(id=id_slot, id_mentora=mentora.id).first()
    if not slot:
        raise NaoEncontrado("Horário não encontrado.")
    if not slot.disponivel or Mentoria.query.filter_by(id_agenda=slot.id).first():
        raise RegraNegocio("Este horário já foi reservado; cancele a mentoria em vez de apagar o horário.")
    db.session.delete(slot)
    db.session.commit()


def agendar(empreendedora: Usuario, dados: dict) -> Mentoria:
    dados = v.corpo(dados)
    id_agenda = v.inteiro(dados, "id_agenda", "o horário")
    tema = v.texto(dados, "tema", "o tema da mentoria", minimo=3, maximo=160)
    slot = db.session.get(AgendaMentora, id_agenda)
    if not slot or not slot.mentora.ativo:
        raise NaoEncontrado("Horário não encontrado.")
    if not slot.disponivel:
        raise Conflito("Este horário acabou de ser reservado. Escolha outro.")
    if slot.inicio_slot <= agora():
        raise RegraNegocio("Este horário já passou.")
    conflito = Mentoria.query.join(AgendaMentora).filter(
        Mentoria.id_empreendedora == empreendedora.id,
        Mentoria.status.in_(["agendada", "em_andamento"]),
        AgendaMentora.inicio_slot < slot.fim_slot,
        AgendaMentora.fim_slot > slot.inicio_slot,
    ).first()
    if conflito:
        raise Conflito("Você já tem uma mentoria nesse horário.")

    slot.disponivel = False
    mentoria = Mentoria(
        id_agenda=slot.id, id_empreendedora=empreendedora.id, tema=tema,
        link_sala=f"https://meet.jit.si/EmpreendaMaisElas-{secrets.token_urlsafe(9)}",
    )
    db.session.add(mentoria)
    db.session.flush()
    quando = slot.inicio_slot.strftime("%d/%m/%Y às %H:%M (UTC)")
    suporte_service.notificar(empreendedora.id, "Mentoria agendada", f"Sua mentoria com {slot.mentora.nome} sobre “{tema}” é em {quando}.", link="/app/mentorias")
    suporte_service.notificar(empreendedora.id, "Mentoria agendada", f"Mentoria com {slot.mentora.nome} em {quando}.", canal="whatsapp")
    suporte_service.notificar(slot.id_mentora, "Nova mentoria agendada", f"{empreendedora.nome} reservou {quando}. Tema: {tema}.", link="/app/sessoes")
    suporte_service.registrar_evento(empreendedora.id, "mentoria_agendada", mentoria.id)
    db.session.commit()
    return mentoria


def _mentoria_da_participante(usuario: Usuario, id_mentoria: int) -> Mentoria:
    mentoria = db.session.get(Mentoria, id_mentoria)
    if not mentoria:
        raise NaoEncontrado("Mentoria não encontrada.")
    if usuario.tipo != "admin" and usuario.id not in (mentoria.id_empreendedora, mentoria.agenda.id_mentora):
        raise NaoEncontrado("Mentoria não encontrada.")  # não revela a existência de sessões alheias
    return mentoria


def listar(usuario: Usuario) -> list[dict]:
    consulta = Mentoria.query.join(AgendaMentora)
    if usuario.tipo == "mentora":
        consulta = consulta.filter(AgendaMentora.id_mentora == usuario.id)
    elif usuario.tipo != "admin":
        consulta = consulta.filter(Mentoria.id_empreendedora == usuario.id)
    return [m.to_dict() for m in consulta.order_by(AgendaMentora.inicio_slot.desc()).all()]


def cancelar(usuario: Usuario, id_mentoria: int) -> Mentoria:
    mentoria = _mentoria_da_participante(usuario, id_mentoria)
    if mentoria.status != "agendada":
        raise RegraNegocio("Só é possível cancelar mentorias agendadas.")
    mentoria.status = "cancelada"
    if mentoria.agenda.inicio_slot > agora():
        mentoria.agenda.disponivel = True  # libera o horário para outra empreendedora
    outra = mentoria.agenda.id_mentora if usuario.id == mentoria.id_empreendedora else mentoria.id_empreendedora
    suporte_service.notificar(outra, "Mentoria cancelada", f"A mentoria “{mentoria.tema}” foi cancelada por {usuario.nome}.", link="/app/mentorias")
    db.session.commit()
    return mentoria


def iniciar(mentora: Usuario, id_mentoria: int) -> Mentoria:
    mentoria = _mentoria_da_participante(mentora, id_mentoria)
    if mentoria.agenda.id_mentora != mentora.id:
        raise Proibido("Apenas a mentora responsável inicia a sessão.")
    if mentoria.status != "agendada":
        raise RegraNegocio("Esta mentoria não está agendada.")
    mentoria.status = "em_andamento"
    suporte_service.notificar(mentoria.id_empreendedora, "Sua mentoria começou", "A mentora já está na sala. Entre pelo link da sessão.", link="/app/mentorias")
    db.session.commit()
    return mentoria


def concluir(mentora: Usuario, id_mentoria: int, dados: dict) -> Mentoria:
    dados = v.corpo(dados)
    mentoria = _mentoria_da_participante(mentora, id_mentoria)
    if mentoria.agenda.id_mentora != mentora.id:
        raise Proibido("Apenas a mentora responsável registra a sessão.")
    if mentoria.status not in ("agendada", "em_andamento"):
        raise RegraNegocio("Esta mentoria não pode ser concluída.")
    mentoria.anotacoes = v.texto(dados, "anotacoes", "as anotações da sessão", minimo=5, maximo=5000)
    mentoria.proximos_passos = v.texto(dados, "proximos_passos", "os próximos passos", obrigatorio=False, maximo=2000)
    mentoria.status = "concluida"
    suporte_service.registrar_evento(mentoria.id_empreendedora, "mentoria_realizada", mentoria.id)
    suporte_service.notificar(
        mentoria.id_empreendedora, "Mentoria concluída",
        "Veja as anotações e os próximos passos e avalie a sua mentora.", link="/app/mentorias",
    )
    db.session.commit()
    return mentoria


def avaliar(empreendedora: Usuario, id_mentoria: int, dados: dict) -> AvaliacaoMentoria:
    dados = v.corpo(dados)
    mentoria = _mentoria_da_participante(empreendedora, id_mentoria)
    if mentoria.id_empreendedora != empreendedora.id:
        raise Proibido("Apenas a empreendedora atendida pode avaliar.")
    if mentoria.status != "concluida":
        raise RegraNegocio("A avaliação fica disponível após a sessão ser concluída.")
    if mentoria.avaliacao:
        raise Conflito("Você já avaliou esta mentoria.")
    avaliacao = AvaliacaoMentoria(
        id_mentoria=mentoria.id,
        nota=v.inteiro(dados, "nota", "a nota", minimo=1, maximo=5),
        comentario=v.texto(dados, "comentario", "o comentário", obrigatorio=False, maximo=1000),
    )
    db.session.add(avaliacao)
    suporte_service.registrar_evento(empreendedora.id, "mentoria_avaliada", mentoria.id)
    suporte_service.notificar(mentoria.agenda.id_mentora, "Você recebeu uma avaliação", f"Nota {avaliacao.nota}/5 para a mentoria “{mentoria.tema}”.", link="/app/sessoes")
    db.session.commit()
    return avaliacao


def avaliacoes(usuario: Usuario) -> list[dict]:
    consulta = AvaliacaoMentoria.query.join(Mentoria).join(AgendaMentora)
    if usuario.tipo == "mentora":
        consulta = consulta.filter(AgendaMentora.id_mentora == usuario.id)
    resultado = []
    for a in consulta.order_by(AvaliacaoMentoria.data_avaliacao.desc()).all():
        item = a.to_dict()
        item.update({"tema": a.mentoria.tema, "mentora": a.mentoria.agenda.mentora.nome, "empreendedora": a.mentoria.empreendedora.nome})
        resultado.append(item)
    return resultado


