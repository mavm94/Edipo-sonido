# Edipo Rey a oscuras

- `/` es el paseo, para el público.
- `/admin` es el plano para colocar y mezclar los sonidos. Pide contraseña.

## Instalarlo en Unraid

*Docker* › *Add Container*:

| Campo | Valor |
|---|---|
| Name | `edipo-sonido` |
| Repository | `ghcr.io/mavm94/edipo-sonido:latest` |
| Network Type | `bridge` |
| Port | Container `80`, Host uno libre (por ejemplo `1114`) |
| Path | Container `/data`, Host `/mnt/user/appdata/edipo-sonido`, Read/Write |
| Variable | Key `CLAVE_ADMIN`, Value tu contraseña, larga |

O copia `deploy/unraid/edipo-sonido.xml` a `/boot/config/plugins/dockerMan/templates-user/` y elígela en *Template*.

**Sin la carpeta `/data` se pierden los audios y la mezcla al actualizar.**

Para que entre gente de fuera, añade en tu túnel de Cloudflare un nombre que apunte a `http://IP-del-Unraid:puerto`, como en En Marca. No le pongas Cloudflare Access: el paseo es público y `/admin` ya tiene su contraseña.

En la carpeta de datos hay `ajustes.json` (la mezcla), `audio/` (tus grabaciones) y `copias/` (una copia diaria de la mezcla, las últimas 30; los audios sustituidos no se guardan).

## Probarlo en un ordenador

    CLAVE_ADMIN=prueba DATOS=./datos PORT=8080 node server/servidor.js
    node --test pruebas/servidor.test.js
