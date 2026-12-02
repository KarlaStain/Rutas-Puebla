import uuid
from datetime import datetime, timezone
from typing import List

from pydantic import BaseModel, Field


class Parada(BaseModel):
    id: str = Field(default_factory=lambda: f"pue-{uuid.uuid4().hex[:8]}")
    nombre: str = Field(min_length=1)
    colonia: str = Field(min_length=1)
    municipio: str = "Puebla"
    latitud: float = Field(ge=-90, le=90)
    longitud: float = Field(ge=-180, le=180)
    rutas: List[str] = Field(default_factory=list)
    activa: bool = True
    creado_en: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
