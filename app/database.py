import os

import redis
from dotenv import load_dotenv

load_dotenv()

REDIS_URL = os.getenv("REDIS_URL")
if not REDIS_URL:
    raise RuntimeError("Falta la variable REDIS_URL en el archivo .env")

redis_client = redis.from_url(REDIS_URL, decode_responses=True)


def probar_conexion():
    try:
        return redis_client.ping()
    except redis.RedisError:
        return False
