from rest_framework_simplejwt.authentication import JWTAuthentication
from .models import User, Company,CompanyUser

class CustomJWTAuthentication(JWTAuthentication):
    def get_user(self, validated_token):
        try:
            user_id = validated_token['user_id']

            if Company.objects.filter(id=user_id).exists():
                return Company.objects.get(id=user_id)

            if CompanyUser.objects.filter(id=user_id).exists():
                user = CompanyUser.objects.get(id=user_id)
                return CompanyUserWrapper(user)   # <-- BURASI ÖNEMLİ

            return User.objects.get(id=user_id)
        except (User.DoesNotExist, CompanyUser.DoesNotExist, Company.DoesNotExist):
            return None
        

class CompanyUserWrapper:
    def __init__(self, user):
        self._user = user

    @property
    def is_authenticated(self):
        return True

    def __getattr__(self, attr):
        # Diğer attribute’ları CompanyUser’dan al
        return getattr(self._user, attr)