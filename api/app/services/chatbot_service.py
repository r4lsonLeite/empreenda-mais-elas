"""Passo 11 do fluxograma: suporte com FAQ e chatbot.

Sem chave configurada, o chatbot responde pela FAQ (busca por palavras-chave).
Com ANTHROPIC_API_KEY definida no SERVIDOR, as respostas passam a ser geradas pelo
Claude. A chave nunca é enviada ao navegador nem gravada no repositório."""
import logging
import re
import unicodedata

from flask import current_app

from app import validacao as v
from app.erros import ErroValidacao
from app.security import limitador_chat

log = logging.getLogger(__name__)

FAQ = [
    {"pergunta": "Como começo a usar a plataforma?", "palavras": ["comecar", "inicio", "primeiro", "passo", "usar"],
     "resposta": "Complete seu perfil (setor, estágio e cidade), responda ao diagnóstico e gere sua trilha personalizada. Tudo pelo menu à esquerda."},
    {"pergunta": "O que é o diagnóstico?", "palavras": ["diagnostico", "questionario", "pontuacao", "nivel", "score"],
     "resposta": "São 10 perguntas simples sobre tecnologia, gestão, finanças, divulgação e formalização. Elas mostram seu nível e onde focar primeiro."},
    {"pergunta": "Qual a diferença entre trilha inicial e acelerada?", "palavras": ["trilha", "inicial", "acelerada", "curso", "conteudo", "aula"],
     "resposta": "Quem ainda não tem negócio recebe a trilha inicial (alfabetização digital e modelo de negócio). Quem já tem negócio ativo recebe a acelerada (cursos avançados e marketplace)."},
    {"pergunta": "Como agendo uma mentoria?", "palavras": ["mentoria", "mentora", "agendar", "agenda", "horario", "sessao"],
     "resposta": "Em “Mentorias”, escolha uma mentora, um horário livre e o tema. Você recebe o link da sala por notificação e pode cancelar se precisar."},
    {"pergunta": "Como vendo meus produtos?", "palavras": ["vender", "loja", "produto", "catalogo", "anuncio", "publicar", "marketplace"],
     "resposta": "Em “Minha loja”, cadastre o produto com preço e estoque e clique em Publicar. O anúncio aparece no marketplace enquanto houver estoque."},
    {"pergunta": "Quais formas de pagamento existem?", "palavras": ["pagamento", "pagar", "pix", "cartao", "credito", "boleto"],
     "resposta": "PIX e cartão de crédito. Nesta versão de demonstração o pagamento é simulado (sandbox): nenhum valor real é cobrado."},
    {"pergunta": "Como consigo microcrédito?", "palavras": ["microcredito", "emprestimo", "dinheiro", "banco", "financiamento", "credito"],
     "resposta": "Em “Parceiros” você vê as ofertas de crédito e capacitação para as quais é elegível de acordo com o seu diagnóstico."},
    {"pergunta": "O que é MEI?", "palavras": ["mei", "cnpj", "formalizar", "formalizacao", "imposto", "nota"],
     "resposta": "MEI é o Microempreendedor Individual: um CNPJ simples, com imposto mensal fixo, que dá acesso a nota fiscal, crédito e INSS. Veja a aula sobre MEI na sua trilha."},
    {"pergunta": "Meus dados estão seguros?", "palavras": ["seguranca", "dados", "senha", "privacidade", "lgpd"],
     "resposta": "Sim. Senhas são guardadas com hash, a sessão usa cookie protegido e dados de cartão nunca são armazenados — só os 4 últimos dígitos."},
]

SISTEMA = (
    "Você é a assistente virtual do Empreenda Mais Elas, plataforma de apoio a mulheres "
    "empreendedoras de baixa renda, de periferias e cidades do interior, muitas com dupla jornada. "
    "Responda em português do Brasil, com linguagem simples, acolhedora e objetiva (no máximo 5 frases). "
    "Ajude com dúvidas sobre a plataforma e sobre empreendedorismo básico (preço, MEI, divulgação, finanças). "
    "Funcionalidades: perfil, diagnóstico, trilhas inicial e acelerada, mentorias, marketplace com PIX/cartão "
    "(simulados nesta versão), parceiros e microcrédito, notificações. Não invente valores, leis ou prazos; "
    "quando não souber, oriente a procurar o SEBRAE ou a administração da plataforma. Nunca peça senhas ou dados de cartão.\n\n"
    "Perguntas frequentes:\n" + "\n".join(f"- {f['pergunta']} {f['resposta']}" for f in FAQ)
)


def _normalizar(texto: str) -> str:
    texto = unicodedata.normalize("NFD", texto.lower())
    return "".join(c for c in texto if unicodedata.category(c) != "Mn")


def responder_por_faq(mensagem: str) -> dict:
    palavras = set(re.findall(r"[a-z]+", _normalizar(mensagem)))
    melhor, pontos = None, 0
    for item in FAQ:
        p = len(palavras & set(item["palavras"]))
        if p > pontos:
            melhor, pontos = item, p
    if melhor:
        return {"resposta": melhor["resposta"], "fonte": "faq", "pergunta_relacionada": melhor["pergunta"]}
    return {
        "resposta": "Não encontrei essa resposta na FAQ. Tente palavras como “trilha”, “mentoria”, “vender” ou “pagamento”, ou escreva para a administração.",
        "fonte": "faq",
    }


def responder(id_usuario: int, dados: dict) -> dict:
    dados = v.corpo(dados)
    mensagem = v.texto(dados, "mensagem", "a mensagem", maximo=800)
    historico = dados.get("historico") or []
    if not isinstance(historico, list):
        raise ErroValidacao("Histórico inválido.")

    chave_limite = f"chat|{id_usuario}"
    limitador_chat.verificar(chave_limite)
    limitador_chat.registrar_falha(chave_limite)  # conta cada mensagem como uso

    api_key = current_app.config.get("ANTHROPIC_API_KEY")
    if not api_key:
        return responder_por_faq(mensagem)

    mensagens = []
    for item in historico[-8:]:
        if isinstance(item, dict) and item.get("papel") in ("usuaria", "assistente") and isinstance(item.get("texto"), str):
            papel = "user" if item["papel"] == "usuaria" else "assistant"
            if mensagens and mensagens[-1]["role"] == papel:
                continue
            mensagens.append({"role": papel, "content": item["texto"][:800]})
    while mensagens and mensagens[0]["role"] != "user":
        mensagens.pop(0)
    if mensagens and mensagens[-1]["role"] == "user":
        mensagens.pop()
    mensagens.append({"role": "user", "content": mensagem})

    try:
        import anthropic

        cliente = anthropic.Anthropic(api_key=api_key, timeout=30.0)
        resposta = cliente.beta.messages.create(
            model=current_app.config["CHATBOT_MODEL"],
            max_tokens=1024,  # respostas curtas de suporte
            system=SISTEMA,
            messages=mensagens,
            output_config={"effort": "low"},
            betas=["server-side-fallback-2026-07-01"],
            fallbacks="default",
        )
        if resposta.stop_reason == "refusal":
            return responder_por_faq(mensagem)
        texto = "".join(bloco.text for bloco in resposta.content if bloco.type == "text").strip()
        return {"resposta": texto or responder_por_faq(mensagem)["resposta"], "fonte": "ia"}
    except Exception as erro:  # noqa: BLE001 - o suporte não pode cair por falha externa
        # Registra apenas o tipo do erro, nunca a chave ou o conteúdo da conversa.
        log.warning("Chatbot indisponível (%s); usando FAQ.", type(erro).__name__)
        return responder_por_faq(mensagem)
