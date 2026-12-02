import json

from fastapi import APIRouter, HTTPException

from app.database import redis_client
from app.models import Parada

router = APIRouter(prefix="/paradas", tags=["Paradas"])


def _clave(parada_id: str) -> str:
    return f"parada:{parada_id}"


@router.post("", status_code=201)
def crear_parada(parada: Parada):
    # nx=True: solo guarda si la clave no existe (operación atómica)
    creada = redis_client.set(_clave(parada.id), parada.model_dump_json(), nx=True)
    if not creada:
        raise HTTPException(status_code=409, detail="La parada ya existe")
    return {"mensaje": "Parada creada", "id": parada.id}


@router.get("")
def listar_paradas():
    paradas = []
    for clave in redis_client.scan_iter(match="parada:*"):
        datos = redis_client.get(clave)
        if datos:
            paradas.append(json.loads(datos))
    paradas.sort(key=lambda p: p.get("creado_en", ""))
    return {"total": len(paradas), "paradas": paradas}


@router.get("/{parada_id}")
def obtener_parada(parada_id: str):
    datos = redis_client.get(_clave(parada_id))
    if not datos:
        raise HTTPException(status_code=404, detail="Parada no encontrada")
    return json.loads(datos)


@router.put("/{parada_id}")
def actualizar_parada(parada_id: str, parada: Parada):
    clave = _clave(parada_id)
    anterior = redis_client.get(clave)
    if not anterior:
        raise HTTPException(status_code=404, detail="Parada no encontrada")

    # Conserva el ID de la URL y la fecha de creación original
    actualizada = Parada.model_validate(
        {
            **parada.model_dump(),
            "id": parada_id,
            "creado_en": json.loads(anterior)["creado_en"],
        }
    )
    redis_client.set(clave, actualizada.model_dump_json())
    return {"mensaje": "Parada actualizada", "parada": actualizada}


@router.delete("/{parada_id}")
def eliminar_parada(parada_id: str):
    if not redis_client.delete(_clave(parada_id)):
        raise HTTPException(status_code=404, detail="Parada no encontrada")
    return {"mensaje": "Parada eliminada", "id": parada_id}
