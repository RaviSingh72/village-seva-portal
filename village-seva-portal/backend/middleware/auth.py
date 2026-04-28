from fastapi import Depends, Header, HTTPException
import firebase_admin.auth as firebase_auth

from firebase_admin_config import db, auth


async def get_current_user(authorization: str = Header(None)) -> dict:
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="No token provided")

    token = authorization.split("Bearer ")[1]

    try:
        decoded = auth.verify_id_token(token)
    except firebase_auth.ExpiredIdTokenError:
        raise HTTPException(status_code=401, detail="Invalid or expired token")
    except firebase_auth.RevokedIdTokenError:
        raise HTTPException(status_code=401, detail="Invalid or expired token")
    except firebase_auth.InvalidIdTokenError:
        raise HTTPException(status_code=401, detail="Invalid or expired token")
    except Exception:
        raise HTTPException(status_code=401, detail="Invalid or expired token")

    uid = decoded.get("uid")

    user_doc = db.collection("users").document(uid).get()
    if not user_doc.exists:
        raise HTTPException(status_code=404, detail="User not found")

    data = user_doc.to_dict()
    return {
        "uid": uid,
        "email": data.get("email"),
        "name": data.get("name"),
        "role": data.get("role"),
        "isActive": data.get("isActive"),
    }


async def get_admin_user(current_user: dict = Depends(get_current_user)) -> dict:
    if current_user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    return current_user
