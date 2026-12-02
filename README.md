# 🚌 Rutas Puebla — Sprint 1

API CRUD de paradas de transporte público de Puebla (FastAPI + Redis Cloud) con
frontend en HTML/CSS/JS y mapa interactivo con Leaflet.

## Requisitos
- Python 3.11+
- Una base de datos en [Redis Cloud](https://redis.io/cloud/) (el plan gratuito sirve)

## Instalación
```bash
python -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate
pip install -r requirements.txt
```

## Configuración
1. Copia `.env.example` a `.env`.
2. En Redis Cloud abre tu base de datos → **Connect** y copia endpoint, usuario y contraseña.
3. Escribe la cadena en `.env`:
   ```
   REDIS_URL=rediss://default:TU_PASSWORD@TU_HOST:PUERTO
   ```
   Si tu base **no** tiene TLS activado, usa el esquema `redis://` en lugar de `rediss://`.

`.env` está en `.gitignore`: no subas tus credenciales al repositorio.

## Ejecución
```bash
uvicorn app.main:app --reload
```
- Aplicación: http://127.0.0.1:8000/
- Swagger: http://127.0.0.1:8000/docs
- Estado de Redis (PING): http://127.0.0.1:8000/estado

## Endpoints
| Método | Ruta | Acción |
|---|---|---|
| POST | `/paradas` | Crear parada |
| GET | `/paradas` | Listar paradas |
| GET | `/paradas/{id}` | Obtener una parada |
| PUT | `/paradas/{id}` | Actualizar parada |
| DELETE | `/paradas/{id}` | Eliminar parada |

Cada parada se guarda en Redis como JSON bajo la clave `parada:{id}`.

## Pruebas manuales
```bash
# Crear
curl -X POST http://127.0.0.1:8000/paradas -H "Content-Type: application/json" \
  -d '{"nombre":"Parada BUAP","colonia":"Los Volcanes","latitud":19.0467,"longitud":-98.2065,"rutas":["Ruta 4","Ruta 61"]}'

# Listar
curl http://127.0.0.1:8000/paradas

# Consultar (usa el id devuelto al crear)
curl http://127.0.0.1:8000/paradas/pue-xxxxxxxx

# Actualizar
curl -X PUT http://127.0.0.1:8000/paradas/pue-xxxxxxxx -H "Content-Type: application/json" \
  -d '{"nombre":"Parada BUAP","colonia":"Los Volcanes","latitud":19.0467,"longitud":-98.2065,"rutas":["Ruta 4"],"activa":false}'

# Eliminar
curl -X DELETE http://127.0.0.1:8000/paradas/pue-xxxxxxxx
```
Un ID inexistente responde `404 {"detail": "Parada no encontrada"}`; crear un ID repetido responde `409`.

## Estructura
```
rutas-puebla/
├── app/        main.py · database.py · models.py · routes.py
├── static/     index.html · styles.css · app.js
├── .env.example
├── requirements.txt
└── README.md
```
