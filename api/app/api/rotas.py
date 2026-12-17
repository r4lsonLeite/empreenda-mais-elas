from flask import make_response, request
from flask_jwt_extended import create_access_token, current_user, set_access_cookies, unset_jwt_cookies, verify_jwt_in_request
from flask_restx import Namespace, Resource

from app.extensions import db
from app.erros import NaoEncontrado
from app.models import Conteudo, OfertaParceiro, Parceiro
from app.security import autenticada
from app.services import (admin_service, aprendizagem_service, auth_service, chatbot_service, marketplace_service,
                          mentoria_service, metricas_service, parceria_service, pedido_service, perfil_service,
                          suporte_service)

from . import api


def corpo():
    return request.get_json(silent=True) or {}


def _sessao(usuario, status=200):
    resposta = make_response({"usuario": usuario.to_dict(incluir_perfil=True)}, status)
    token = create_access_token(identity=str(usuario.id), additional_claims={"tipo": usuario.tipo})
    set_access_cookies(resposta, token)
    return resposta


def usuario_opcional():
    try:
        verify_jwt_in_request(optional=True)
        return current_user
    except Exception:  # noqa: BLE001 - token inválido em rota pública = visitante
        return None


# ------------------------------------------------------------------ saúde
saude = Namespace("saude", description="Verificação da API")


@saude.route("")
class Saude(Resource):
    def get(self):
        return {"status": "ok", "servico": "empreenda-mais-elas"}


# ------------------------------------------------------------------ autenticação
auth = Namespace("auth", description="Cadastro, login e sessão (cookie httpOnly + CSRF)")


@auth.route("/cadastro")
class Cadastro(Resource):
    def post(self):
        """UC Cadastrar Usuária (empreendedora ou cliente)."""
        return _sessao(auth_service.cadastrar(corpo()), 201)


@auth.route("/login")
class Login(Resource):
    def post(self):
        return _sessao(auth_service.autenticar(corpo()))


@auth.route("/logout")
class Logout(Resource):
    def post(self):
        resposta = make_response({"message": "Sessão encerrada."})
        unset_jwt_cookies(resposta)
        return resposta


@auth.route("/me")
class Eu(Resource):
    @autenticada()
    def get(self):
        return {"usuario": current_user.to_dict(incluir_perfil=True)}


# ------------------------------------------------------------------ perfil
perfil = Namespace("perfil", description="Completar perfil (setor, estágio, localização)")


@perfil.route("")
class Perfil(Resource):
    @autenticada()
    def get(self):
        return {"usuario": current_user.to_dict(incluir_perfil=True), "enderecos": [e.to_dict() for e in current_user.enderecos]}

    @autenticada()
    def put(self):
        return {"usuario": perfil_service.atualizar(current_user, corpo()).to_dict(incluir_perfil=True)}


@perfil.route("/senha")
class Senha(Resource):
    @autenticada()
    def put(self):
        auth_service.alterar_senha(current_user, corpo())
        return {"message": "Senha alterada com sucesso."}


@perfil.route("/enderecos/<int:id_endereco>")
class EnderecoItem(Resource):
    @autenticada()
    def delete(self, id_endereco):
        perfil_service.remover_endereco(current_user, id_endereco)
        return {"message": "Endereço removido."}


# ------------------------------------------------------------------ aprendizagem
aprendizagem = Namespace("aprendizagem", description="Diagnóstico, trilhas e conteúdos")


@aprendizagem.route("/diagnostico/questionario")
class Questionario(Resource):
    def get(self):
        return aprendizagem_service.questionario()


@aprendizagem.route("/diagnosticos")
class Diagnosticos(Resource):
    @autenticada("empreendedora")
    def get(self):
        from app.models import Diagnostico

        itens = Diagnostico.query.filter_by(id_usuario=current_user.id).order_by(Diagnostico.data_aplicacao.desc()).all()
        return [d.to_dict() for d in itens]

    @autenticada("empreendedora")
    def post(self):
        """UC Realizar Diagnóstico de Perfil."""
        return aprendizagem_service.realizar_diagnostico(current_user, corpo()).to_dict(), 201


@aprendizagem.route("/trilha")
class TrilhaAtiva(Resource):
    @autenticada("empreendedora")
    def get(self):
        trilha = aprendizagem_service.trilha_ativa(current_user.id)
        if not trilha:
            from app.models import Trilha

            trilha = Trilha.query.filter_by(id_usuario=current_user.id).order_by(Trilha.id.desc()).first()
        return {"trilha": aprendizagem_service.serializar_trilha(trilha) if trilha else None}


@aprendizagem.route("/trilha/gerar")
class GerarTrilha(Resource):
    @autenticada("empreendedora")
    def post(self):
        """UC Gerar Trilha Personalizada."""
        return {"trilha": aprendizagem_service.serializar_trilha(aprendizagem_service.gerar_trilha(current_user))}, 201


@aprendizagem.route("/conteudos")
class Conteudos(Resource):
    @autenticada()
    def get(self):
        consulta = Conteudo.query
        if current_user.tipo != "admin":
            consulta = consulta.filter_by(visibilidade="publico")
        return [c.to_dict() for c in consulta.order_by(Conteudo.nivel, Conteudo.id).all()]

    @autenticada("admin")
    def post(self):
        return aprendizagem_service.salvar_conteudo(corpo()).to_dict(completo=True), 201


@aprendizagem.route("/conteudos/<int:id_conteudo>")
class ConteudoItem(Resource):
    @autenticada()
    def get(self, id_conteudo):
        """UC Consumir Conteúdos."""
        return aprendizagem_service.obter_conteudo(current_user, id_conteudo)

    @autenticada("admin")
    def put(self, id_conteudo):
        conteudo = db.session.get(Conteudo, id_conteudo) or _404("Conteúdo não encontrado.")
        return aprendizagem_service.salvar_conteudo(corpo(), conteudo).to_dict(completo=True)

    @autenticada("admin")
    def delete(self, id_conteudo):
        conteudo = db.session.get(Conteudo, id_conteudo) or _404("Conteúdo não encontrado.")
        conteudo.visibilidade = "rascunho"  # preserva trilhas e progresso existentes
        db.session.commit()
        return {"message": "Conteúdo despublicado."}


@aprendizagem.route("/conteudos/<int:id_conteudo>/progresso")
class Progresso(Resource):
    @autenticada("empreendedora")
    def put(self, id_conteudo):
        return aprendizagem_service.registrar_progresso(current_user, id_conteudo, corpo())


def _404(mensagem):
    raise NaoEncontrado(mensagem)


# ------------------------------------------------------------------ mentorias
mentorias = Namespace("mentorias", description="Agenda, sessões e avaliações de mentoria")


@mentorias.route("/mentoras")
class Mentoras(Resource):
    @autenticada()
    def get(self):
        return mentoria_service.listar_mentoras()


@mentorias.route("/agenda")
class Agenda(Resource):
    @autenticada("mentora")
    def get(self):
        return mentoria_service.minha_agenda(current_user)

    @autenticada("mentora")
    def post(self):
        return mentoria_service.criar_horario(current_user, corpo()).to_dict(), 201


@mentorias.route("/agenda/<int:id_slot>")
class AgendaItem(Resource):
    @autenticada("mentora")
    def delete(self, id_slot):
        mentoria_service.remover_horario(current_user, id_slot)
        return {"message": "Horário removido."}


@mentorias.route("")
class Mentorias(Resource):
    @autenticada()
    def get(self):
        return mentoria_service.listar(current_user)

    @autenticada("empreendedora")
    def post(self):
        """UC Agendar Mentoria."""
        return mentoria_service.agendar(current_user, corpo()).to_dict(), 201


@mentorias.route("/<int:id_mentoria>/cancelar")
class Cancelar(Resource):
    @autenticada("empreendedora", "mentora", "admin")
    def post(self, id_mentoria):
        return mentoria_service.cancelar(current_user, id_mentoria).to_dict()


@mentorias.route("/<int:id_mentoria>/iniciar")
class Iniciar(Resource):
    @autenticada("mentora")
    def post(self, id_mentoria):
        return mentoria_service.iniciar(current_user, id_mentoria).to_dict()


@mentorias.route("/<int:id_mentoria>/concluir")
class Concluir(Resource):
    @autenticada("mentora")
    def post(self, id_mentoria):
        """UC Realizar Mentoria (registro de notas e próximos passos)."""
        return mentoria_service.concluir(current_user, id_mentoria, corpo()).to_dict()


@mentorias.route("/<int:id_mentoria>/avaliacao")
class Avaliar(Resource):
    @autenticada("empreendedora")
    def post(self, id_mentoria):
        """UC Avaliar Mentoria."""
        return mentoria_service.avaliar(current_user, id_mentoria, corpo()).to_dict(), 201


@mentorias.route("/avaliacoes")
class Avaliacoes(Resource):
    @autenticada("mentora", "admin")
    def get(self):
        return mentoria_service.avaliacoes(current_user)


# ------------------------------------------------------------------ marketplace
marketplace = Namespace("marketplace", description="Vitrine pública, catálogo da vendedora, pedidos e pagamentos")


@marketplace.route("/anuncios")
class Anuncios(Resource):
    def get(self):
        """UC Navegar Marketplace (público)."""
        return marketplace_service.navegar(request.args)


@marketplace.route("/anuncios/<int:id_anuncio>")
class AnuncioItem(Resource):
    def get(self, id_anuncio):
        return marketplace_service.detalhe_anuncio(id_anuncio)


@marketplace.route("/categorias")
class Categorias(Resource):
    def get(self):
        return list(marketplace_service.CATEGORIAS)


@marketplace.route("/loja/produtos")
class MeusProdutos(Resource):
    @autenticada("empreendedora")
    def get(self):
        return marketplace_service.meus_produtos(current_user)

    @autenticada("empreendedora")
    def post(self):
        """UC Publicar Produto/Serviço (apenas EMPREENDEDORA)."""
        return marketplace_service.salvar_produto(current_user, corpo()).to_dict(), 201


@marketplace.route("/loja/produtos/<int:id_produto>")
class MeuProduto(Resource):
    @autenticada("empreendedora")
    def put(self, id_produto):
        """UC Gerenciar Catálogo."""
        return marketplace_service.salvar_produto(current_user, corpo(), id_produto).to_dict()

    @autenticada("empreendedora")
    def delete(self, id_produto):
        marketplace_service.remover(current_user, id_produto)
        return {"message": "Produto removido do catálogo."}


@marketplace.route("/loja/produtos/<int:id_produto>/publicar")
class Publicar(Resource):
    @autenticada("empreendedora")
    def post(self, id_produto):
        return marketplace_service.publicar(current_user, id_produto).to_dict()


@marketplace.route("/loja/produtos/<int:id_produto>/pausar")
class Pausar(Resource):
    @autenticada("empreendedora")
    def post(self, id_produto):
        return marketplace_service.pausar(current_user, id_produto).to_dict()


@marketplace.route("/loja/vendas")
class Vendas(Resource):
    @autenticada("empreendedora")
    def get(self):
        return pedido_service.vendas(current_user)


@marketplace.route("/loja/vendas/<int:id_pedido>/status")
class StatusVenda(Resource):
    @autenticada("empreendedora")
    def post(self, id_pedido):
        return pedido_service.atualizar_status_venda(current_user, id_pedido, corpo()).to_dict()


@marketplace.route("/pedidos")
class Pedidos(Resource):
    @autenticada()
    def get(self):
        return pedido_service.meus_pedidos(current_user)

    @autenticada("empreendedora", "cliente", "mentora")
    def post(self):
        """UC Realizar Pedido."""
        return pedido_service.criar_pedido(current_user, corpo()).to_dict(), 201


@marketplace.route("/pedidos/<int:id_pedido>")
class PedidoItem(Resource):
    @autenticada()
    def get(self, id_pedido):
        return pedido_service.detalhe(current_user, id_pedido)


@marketplace.route("/pedidos/<int:id_pedido>/cancelar")
class CancelarPedido(Resource):
    @autenticada()
    def post(self, id_pedido):
        return pedido_service.cancelar(current_user, id_pedido).to_dict()


@marketplace.route("/pedidos/<int:id_pedido>/pagamentos")
class Pagar(Resource):
    @autenticada()
    def post(self, id_pedido):
        """UC Pagar Pedido (PIX ou cartão — gateway sandbox)."""
        return pedido_service.pagar(current_user, id_pedido, corpo()).to_dict(), 201


@marketplace.route("/pagamentos/<int:id_pagamento>/confirmar-pix")
class ConfirmarPix(Resource):
    @autenticada()
    def post(self, id_pagamento):
        return pedido_service.confirmar_pix(current_user, id_pagamento).to_dict()


# ------------------------------------------------------------------ parceiros
parceiros = Namespace("parceiros", description="Parceiros (SEBRAE, bancos, redes) e ofertas elegíveis")


@parceiros.route("")
class Parceiros(Resource):
    def get(self):
        return parceria_service.listar(usuario_opcional())

    @autenticada("admin")
    def post(self):
        return parceria_service.salvar_parceiro(corpo()).to_dict(), 201


@parceiros.route("/<int:id_parceiro>")
class ParceiroItem(Resource):
    @autenticada("admin")
    def put(self, id_parceiro):
        parceiro = db.session.get(Parceiro, id_parceiro) or _404("Parceiro não encontrado.")
        return parceria_service.salvar_parceiro(corpo(), parceiro).to_dict()

    @autenticada("admin")
    def delete(self, id_parceiro):
        parceiro = db.session.get(Parceiro, id_parceiro) or _404("Parceiro não encontrado.")
        db.session.delete(parceiro)
        db.session.commit()
        return {"message": "Parceiro removido."}


@parceiros.route("/ofertas")
class Ofertas(Resource):
    @autenticada("admin")
    def post(self):
        return parceria_service.salvar_oferta(corpo()).to_dict(), 201


@parceiros.route("/ofertas/<int:id_oferta>")
class OfertaItem(Resource):
    @autenticada("admin")
    def put(self, id_oferta):
        oferta = db.session.get(OfertaParceiro, id_oferta) or _404("Oferta não encontrada.")
        return parceria_service.salvar_oferta(corpo(), oferta).to_dict()

    @autenticada("admin")
    def delete(self, id_oferta):
        oferta = db.session.get(OfertaParceiro, id_oferta) or _404("Oferta não encontrada.")
        db.session.delete(oferta)
        db.session.commit()
        return {"message": "Oferta removida."}


@parceiros.route("/ofertas/<int:id_oferta>/interesse")
class Interesse(Resource):
    @autenticada()
    def post(self, id_oferta):
        return parceria_service.registrar_interesse(current_user, id_oferta)


# ------------------------------------------------------------------ notificações, métricas, suporte
notificacoes = Namespace("notificacoes", description="Notificações da usuária")


@notificacoes.route("")
class Notificacoes(Resource):
    @autenticada()
    def get(self):
        return suporte_service.listar_notificacoes(current_user)


@notificacoes.route("/lidas")
class TodasLidas(Resource):
    @autenticada()
    def post(self):
        suporte_service.marcar_lida(current_user)
        return {"message": "Notificações marcadas como lidas."}


@notificacoes.route("/<int:id_notificacao>/lida")
class Lida(Resource):
    @autenticada()
    def post(self, id_notificacao):
        suporte_service.marcar_lida(current_user, id_notificacao)
        return {"message": "Notificação marcada como lida."}


metricas = Namespace("metricas", description="Acompanhamento por métricas")


@metricas.route("/minhas")
class MinhasMetricas(Resource):
    @autenticada("empreendedora")
    def get(self):
        return metricas_service.painel_empreendedora(current_user)


suporte = Namespace("suporte", description="FAQ e chatbot")


@suporte.route("/faq")
class Faq(Resource):
    def get(self):
        return [{"pergunta": f["pergunta"], "resposta": f["resposta"]} for f in chatbot_service.FAQ]


@suporte.route("/chat")
class Chat(Resource):
    @autenticada()
    def post(self):
        return chatbot_service.responder(current_user.id, corpo())


# ------------------------------------------------------------------ administração
admin = Namespace("admin", description="Administração do ecossistema")


@admin.route("/metricas")
class Impacto(Resource):
    @autenticada("admin")
    def get(self):
        return metricas_service.painel_impacto()


@admin.route("/usuarias")
class Usuarias(Resource):
    @autenticada("admin")
    def get(self):
        return admin_service.listar_usuarias(request.args)


@admin.route("/usuarias/<int:id_usuario>/status")
class StatusUsuaria(Resource):
    @autenticada("admin")
    def put(self, id_usuario):
        return admin_service.alterar_status(current_user, id_usuario, corpo()).to_dict()


@admin.route("/mentoras")
class NovaMentora(Resource):
    @autenticada("admin")
    def post(self):
        return admin_service.criar_mentora(corpo()), 201


@admin.route("/mentorias")
class TodasMentorias(Resource):
    @autenticada("admin")
    def get(self):
        return mentoria_service.listar(current_user)


@admin.route("/comunicados")
class Comunicados(Resource):
    @autenticada("admin")
    def get(self):
        return admin_service.historico_notificacoes()

    @autenticada("admin")
    def post(self):
        """UC Enviar Notificação (comunicado em massa)."""
        return admin_service.enviar_comunicado(corpo()), 201


for ns, caminho in [(saude, "/saude"), (auth, "/auth"), (perfil, "/perfil"), (aprendizagem, "/aprendizagem"),
                    (mentorias, "/mentorias"), (marketplace, "/marketplace"), (parceiros, "/parceiros"),
                    (notificacoes, "/notificacoes"), (metricas, "/metricas"), (suporte, "/suporte"), (admin, "/admin")]:
    api.add_namespace(ns, path=caminho)
