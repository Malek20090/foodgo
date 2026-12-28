import jwt
from jwt import PyJWKClient
from fastapi import Depends, HTTPException
from fastapi.security import OAuth2AuthorizationCodeBearer
from config import KEYCLOAK, ISSUER, CERTS_URL

oauth2 = OAuth2AuthorizationCodeBearer(
    authorizationUrl=KEYCLOAK + "/protocol/openid-connect/auth",
    tokenUrl=KEYCLOAK + "/protocol/openid-connect/token",
)
jwks = PyJWKClient(CERTS_URL)

def current_user(token: str = Depends(oauth2)):
    try:
        key = jwks.get_signing_key_from_jwt(token)
        return jwt.decode(token, key.key, algorithms=["RS256"],
                          issuer=ISSUER, options={"verify_aud": False})
    except Exception:
        raise HTTPException(401, "Token invalide")

def require_roles(*roles):
    def checker(user=Depends(current_user)):
        have = set(user.get("realm_access", {}).get("roles", []))
        if not have & set(roles):
            raise HTTPException(403, "Accès refusé")
        return user
    return checker