"""Valores generados con Django 5.2 + SimpleJWT 5.4.0 reales y datos ficticios.

Se produjeron con un proyecto Django mínimo con la misma configuración JWT que
sinvcar-main (HS256, user_id, token_type, jti) y la clave ficticia de abajo.
Sirven para comprobar que FastAPI verifica exactamente lo que emite Django.
"""

CLAVE_FICTICIA = "clave-ficticia-de-pruebas-sinvcar-no-usar-en-produccion"
PASSWORD = "Clave-Ficticia-1"

HASH_SHA256_1M = (
    "pbkdf2_sha256$1000000$SalFicticia0123456789A$YGocU616uD439I6+Yr8rLOLCz/0ub6Yrk5pYIVUfY3M="
)
HASH_SHA256_1000 = (
    "pbkdf2_sha256$1000$SalFicticia0123456789A$5Ds1ykkG3gXdAhcjuIHw7Bq83FMbXUAFcof5fMEB0WQ="
)
HASH_SHA1_1000 = "pbkdf2_sha1$1000$SalFicticia0123456789A$GZ/+iz2q/hEalbgbEw8zhjiQywU="
HASH_SALT_CORTA = "pbkdf2_sha256$1000$salcorta$sWO9fqE8YNjLyF6LXwTJAFFk1AJ6N65neti+qslxo6k="

# Tokens de Django para user_id=42, con exp en el año 2096.
DJANGO_REFRESH = (
    "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ0b2tlbl90eXBlIjoicmVmcmVzaCIsImV4cCI6NDAwNDIzMDgy"
    "OSwiaWF0IjoxNzk2NzEwODI5LCJqdGkiOiI5MDE0OTkwNDNkZTM0YjQ1YWI5NTY4OGJjZWVmMzA3MSIsInVzZXJf"
    "aWQiOjQyfQ.Ey0AJsIHaWHJvZKWTz0NluDMMxBQtit2eETTJYIyH80"
)
DJANGO_ACCESS = (
    "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ0b2tlbl90eXBlIjoiYWNjZXNzIiwiZXhwIjo0MDA0MjMwODI5"
    "LCJpYXQiOjE3OTY3MTA4MjksImp0aSI6IjFmNjMxMDUzYzYwODQ1NGM4MDMxNjhmOTMxNzQyMDQ4IiwidXNlcl9p"
    "ZCI6NDJ9.w4ju7YLYSPpquu6Iaioyno18Si4AdRlhky4m2fy0n6A"
)
DJANGO_REFRESH_PAYLOAD = {
    "token_type": "refresh",
    "exp": 4004230829,
    "iat": 1796710829,
    "jti": "901499043de34b45ab95688bceef3071",
    "user_id": 42,
}
DJANGO_ACCESS_PAYLOAD = {
    "token_type": "access",
    "exp": 4004230829,
    "iat": 1796710829,
    "jti": "1f631053c608454c803168f931742048",
    "user_id": 42,
}
