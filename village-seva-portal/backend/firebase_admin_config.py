import os
import firebase_admin
from firebase_admin import credentials, firestore, auth as firebase_auth
from dotenv import load_dotenv

load_dotenv()

db = None
auth = None


def initialize_firebase():
    global db, auth

    if firebase_admin._apps:
        db = firestore.client()
        auth = firebase_auth
        return

    try:
        service_account = {
            "type": "service_account",
            "project_id": os.getenv("FIREBASE_PROJECT_ID"),
            "private_key_id": os.getenv("FIREBASE_PRIVATE_KEY_ID"),
            "private_key": os.getenv("FIREBASE_PRIVATE_KEY", "").replace("\\n", "\n"),
            "client_email": os.getenv("FIREBASE_CLIENT_EMAIL"),
            "client_id": os.getenv("FIREBASE_CLIENT_ID"),
            "auth_uri": "https://accounts.google.com/o/oauth2/auth",
            "token_uri": "https://oauth2.googleapis.com/token",
        }

        cred = credentials.Certificate(service_account)
        firebase_admin.initialize_app(cred)

        db = firestore.client()
        auth = firebase_auth
        print("Firebase initialized successfully.")

    except Exception as e:
        print(f"Firebase initialization error: {e}")
        db = None
        auth = None
