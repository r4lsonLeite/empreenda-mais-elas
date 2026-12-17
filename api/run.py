import os

from app import create_app

app = create_app()

if __name__ == "__main__":
    # debug só quando FLASK_DEBUG=1 (nunca em produção)
    app.run(host="127.0.0.1", port=int(os.getenv("PORT", "7000")), debug=os.getenv("FLASK_DEBUG") == "1")
