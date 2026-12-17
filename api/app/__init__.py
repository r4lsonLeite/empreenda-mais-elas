import logging

import click
from flask import Flask

from .config import Config
from .extensions import db, jwt


def create_app(config_class=Config) -> Flask:
    app = Flask(__name__)
    app.config.from_object(config_class.load())
    logging.basicConfig(level=logging.INFO)

    db.init_app(app)
    jwt.init_app(app)

    from . import security  # registra os callbacks do JWT
    from .api import api_blueprint

    app.register_blueprint(api_blueprint)
    app.after_request(security.aplicar_cabecalhos_seguranca)

    @app.errorhandler(404)
    def nao_encontrado(_erro):
        return {"message": "Recurso não encontrado."}, 404

    @app.errorhandler(413)
    def grande_demais(_erro):
        return {"message": "Requisição grande demais."}, 413

    @app.errorhandler(500)
    def erro_interno(_erro):
        db.session.rollback()
        return {"message": "Erro interno. Tente novamente em instantes."}, 500

    @app.get("/")
    def raiz():
        return {"servico": "Empreenda Mais Elas API", "saude": "/api/v1/saude"}

    with app.app_context():
        from . import seed

        db.create_all()
        seed.inicializar()

    @app.cli.command("criar-admin")
    @click.option("--nome", prompt=True)
    @click.option("--email", prompt=True)
    @click.password_option()
    def criar_admin(nome, email, password):
        """Cria uma administradora sem gravar senha em arquivo."""
        from .models import Usuario

        email = email.strip().lower()
        if Usuario.query.filter_by(email=email).first():
            raise click.ClickException("E-mail já cadastrado.")
        if len(password) < 10:
            raise click.ClickException("A senha deve ter pelo menos 10 caracteres.")
        admin = Usuario(nome=nome, email=email, tipo="admin")
        admin.definir_senha(password)
        db.session.add(admin)
        db.session.commit()
        click.echo("Administradora criada.")

    return app
