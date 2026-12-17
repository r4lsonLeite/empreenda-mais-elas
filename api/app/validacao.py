"""Validação de entrada: todo dado vindo do cliente passa por aqui antes de chegar ao banco."""
import re
from datetime import datetime
from decimal import Decimal, InvalidOperation

from .erros import ErroValidacao

EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[a-zA-Z]{2,}$")
CEP_RE = re.compile(r"^\d{5}-?\d{3}$")
UFS = {
    "AC", "AL", "AP", "AM", "BA", "CE", "DF", "ES", "GO", "MA", "MT", "MS", "MG", "PA", "PB",
    "PR", "PE", "PI", "RJ", "RN", "RS", "RO", "RR", "SC", "SP", "SE", "TO",
}


def corpo(payload) -> dict:
    if not isinstance(payload, dict):
        raise ErroValidacao("Envie os dados em formato JSON.")
    return payload


def texto(dados: dict, campo: str, rotulo: str, *, obrigatorio=True, minimo=1, maximo=255) -> str | None:
    valor = dados.get(campo)
    if valor is None or (isinstance(valor, str) and not valor.strip()):
        if obrigatorio:
            raise ErroValidacao(f"Informe {rotulo}.")
        return None
    if not isinstance(valor, str):
        raise ErroValidacao(f"{rotulo.capitalize()} inválido(a).")
    valor = valor.strip()
    if len(valor) < minimo:
        raise ErroValidacao(f"{rotulo.capitalize()} deve ter pelo menos {minimo} caracteres.")
    if len(valor) > maximo:
        raise ErroValidacao(f"{rotulo.capitalize()} deve ter no máximo {maximo} caracteres.")
    return valor


def email(dados: dict, campo="email") -> str:
    valor = texto(dados, campo, "o e-mail", maximo=160).lower()
    if not EMAIL_RE.match(valor):
        raise ErroValidacao("E-mail inválido.")
    return valor


def senha_forte(dados: dict, campo="senha") -> str:
    valor = dados.get(campo)
    if not isinstance(valor, str) or len(valor) < 8:
        raise ErroValidacao("A senha deve ter pelo menos 8 caracteres.")
    if len(valor) > 128:
        raise ErroValidacao("A senha deve ter no máximo 128 caracteres.")
    if not (re.search(r"[A-Za-z]", valor) and re.search(r"\d", valor)):
        raise ErroValidacao("A senha deve conter letras e números.")
    return valor


def telefone(dados: dict, campo="telefone") -> str | None:
    valor = texto(dados, campo, "o telefone", obrigatorio=False, maximo=30)
    if valor and len(re.sub(r"\D", "", valor)) < 10:
        raise ErroValidacao("Telefone deve ter DDD e número.")
    return valor


def inteiro(dados: dict, campo: str, rotulo: str, *, minimo=None, maximo=None, obrigatorio=True) -> int | None:
    valor = dados.get(campo)
    if valor is None or valor == "":
        if obrigatorio:
            raise ErroValidacao(f"Informe {rotulo}.")
        return None
    if isinstance(valor, bool):
        raise ErroValidacao(f"{rotulo.capitalize()} inválido(a).")
    try:
        valor = int(valor)
    except (TypeError, ValueError):
        raise ErroValidacao(f"{rotulo.capitalize()} deve ser um número inteiro.") from None
    if minimo is not None and valor < minimo:
        raise ErroValidacao(f"{rotulo.capitalize()} deve ser no mínimo {minimo}.")
    if maximo is not None and valor > maximo:
        raise ErroValidacao(f"{rotulo.capitalize()} deve ser no máximo {maximo}.")
    return valor


def dinheiro(dados: dict, campo: str, rotulo: str) -> Decimal:
    valor = dados.get(campo)
    try:
        valor = Decimal(str(valor).replace(",", ".")).quantize(Decimal("0.01"))
    except (InvalidOperation, TypeError, ValueError):
        raise ErroValidacao(f"Informe {rotulo} válido.") from None
    if valor <= 0 or valor > Decimal("1000000"):
        raise ErroValidacao(f"{rotulo.capitalize()} deve ser maior que zero.")
    return valor


def escolha(dados: dict, campo: str, rotulo: str, opcoes, *, obrigatorio=True, padrao=None):
    valor = dados.get(campo, padrao)
    if valor in (None, ""):
        if obrigatorio:
            raise ErroValidacao(f"Informe {rotulo}.")
        return padrao
    if valor not in opcoes:
        raise ErroValidacao(f"{rotulo.capitalize()} inválido(a). Opções: {', '.join(opcoes)}.")
    return valor


def booleano(dados: dict, campo: str, padrao=False) -> bool:
    valor = dados.get(campo, padrao)
    if isinstance(valor, bool):
        return valor
    raise ErroValidacao(f"O campo {campo} deve ser verdadeiro ou falso.")


def data_hora(dados: dict, campo: str, rotulo: str) -> datetime:
    valor = dados.get(campo)
    if not isinstance(valor, str):
        raise ErroValidacao(f"Informe {rotulo}.")
    try:
        dt = datetime.fromisoformat(valor.replace("Z", "+00:00"))
    except ValueError:
        raise ErroValidacao(f"{rotulo.capitalize()} em formato inválido.") from None
    if dt.tzinfo is not None:
        from datetime import timezone

        dt = dt.astimezone(timezone.utc).replace(tzinfo=None)
    return dt


def url(dados: dict, campo: str, rotulo: str, *, obrigatorio=False) -> str | None:
    valor = texto(dados, campo, rotulo, obrigatorio=obrigatorio, maximo=500)
    if valor and not valor.startswith("https://"):
        raise ErroValidacao(f"{rotulo.capitalize()} deve começar com https://.")
    return valor


def endereco(dados) -> dict:
    if not isinstance(dados, dict):
        raise ErroValidacao("Informe o endereço.")
    cep = texto(dados, "cep", "o CEP", maximo=9)
    if not CEP_RE.match(cep):
        raise ErroValidacao("CEP inválido (use 00000-000).")
    estado = texto(dados, "estado", "o estado (UF)", maximo=2).upper()
    if estado not in UFS:
        raise ErroValidacao("UF inválida.")
    return {
        "logradouro": texto(dados, "logradouro", "o logradouro", maximo=200),
        "cidade": texto(dados, "cidade", "a cidade", maximo=120),
        "estado": estado,
        "cep": cep if "-" in cep else f"{cep[:5]}-{cep[5:]}",
    }
