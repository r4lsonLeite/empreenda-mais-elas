from datetime import datetime, timezone


def agora() -> datetime:
    """Data/hora atual em UTC sem tzinfo (compatível com SQLite e PostgreSQL)."""
    return datetime.now(timezone.utc).replace(tzinfo=None)


def iso(valor: datetime | None) -> str | None:
    return valor.isoformat() + "Z" if valor else None
