import os

# app.main crea la aplicación al importarse y exige configuración. Valores
# ficticios para tests; las pruebas de integración pasan su propia Settings.
os.environ.setdefault("DATABASE_URL", "postgresql+asyncpg://test:test@localhost:55432/test")
os.environ.setdefault("REDIS_URL", "redis://localhost:56379/15")
os.environ.setdefault("JWT_SIGNING_KEY", "clave-ficticia-de-pruebas")
