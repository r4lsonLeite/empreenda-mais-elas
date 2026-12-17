class ErroAplicacao(Exception):
    status = 400

    def __init__(self, mensagem: str, status: int | None = None):
        super().__init__(mensagem)
        self.mensagem = mensagem
        if status:
            self.status = status


class ErroValidacao(ErroAplicacao):
    status = 400


class RegraNegocio(ErroAplicacao):
    status = 422


class Conflito(ErroAplicacao):
    status = 409


class NaoEncontrado(ErroAplicacao):
    status = 404


class Proibido(ErroAplicacao):
    status = 403


class NaoAutenticado(ErroAplicacao):
    status = 401


class MuitasTentativas(ErroAplicacao):
    status = 429
