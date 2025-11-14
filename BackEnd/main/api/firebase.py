import firebase_admin
from firebase_admin import credentials, auth as firebase_auth

# Firebase yalnızca bir kez başlatılır
if not firebase_admin._apps:
    cred = credentials.Certificate("C:/Users/user/BİLSOFT-PROJE/BackEnd/main/firebase.json")
    firebase_admin.initialize_app(cred)
