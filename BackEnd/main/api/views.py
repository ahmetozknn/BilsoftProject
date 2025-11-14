from rest_framework import viewsets, status, generics,permissions
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework_simplejwt.tokens import RefreshToken
from django.contrib.auth.hashers import make_password, check_password
from django.contrib.auth import authenticate
import json,os
from datetime import datetime, timedelta, date
from django.db.models import Count, Avg
from django.db import models 
from rest_framework.permissions import BasePermission
from datetime import datetime
from django.db.models import Count
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from rest_framework_simplejwt.views import TokenObtainPairView
from django.conf import settings
from rest_framework import generics, permissions
from .auth_backend import CustomJWTAuthentication, CompanyUserWrapper
from .models import (
    Branch, CompanyUser, Vehicle, Maintenance,
    Insurance, Inspection, User, Company,Task
)
from .serializers import (
    BranchSerializer, CompanyUserSerializer,
    VehicleSerializer, MaintenanceSerializer,
    InsuranceSerializer, InspectionSerializer,
    UserSerializer, CompanySerializer,CompanyUserSerializer,TaskSerializer
)
from .auth_backend import CustomJWTAuthentication

class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):
    

    @classmethod
    def get_token(cls, user):
        token = super().get_token(user)
        # Token içine kullanıcı bilgilerini ekleyebilirsin (opsiyonel)
        token['email'] = user.email
        return token

    def validate(self, attrs):
        data = super().validate(attrs)
        user = self.user

        # 🔹 Login sonrası ek bilgiler
        data['user_id'] = user.id
        data['first_name'] = user.first_name
        data['last_name'] = user.last_name
        data['email'] = user.email
        data['company'] = user.company.id if user.company else None
        data['company_name'] = user.company.name if user.company else ""

        return data


class CustomLoginView(TokenObtainPairView):
    serializer_class = CustomTokenObtainPairSerializer


@api_view(['GET'])
@permission_classes([AllowAny])
def get_cities(request):
    file_path = os.path.join(settings.BASE_DIR,  'api', 'utils', 'sehirler.json')
    with open(file_path, 'r', encoding='utf-8') as f:
        cities = json.load(f)
    return Response(cities)

@api_view(['GET'])
@permission_classes([AllowAny])
def get_districts(request):
    city_id = request.query_params.get('city_id')
    if not city_id:
        return Response([])

    with open('api/utils/ilceler.json', 'r', encoding='utf-8') as f:
        all_districts = json.load(f)

    # city_id ile filtrele
    districts = [d for d in all_districts if str(d['sehir_id']) == str(city_id)]
    return Response(districts)
# -----------------------------------------------------------------------------
# 🔹 GOOGLE LOGIN (Firebase)
# -----------------------------------------------------------------------------

@api_view(['POST'])
@permission_classes([AllowAny])
def google_login(request):
    from .firebase import firebase_auth
    id_token = request.data.get('token')
    if not id_token:
        return Response({"error": "Token gerekli"}, status=status.HTTP_400_BAD_REQUEST)

    try:
        decoded_token = firebase_auth.verify_id_token(id_token)
        email = decoded_token.get('email', '')
        name = decoded_token.get('name', '')
        first_name = name.split()[0] if name else ''
        last_name = ' '.join(name.split()[1:]) if name else ''

        user, _ = User.objects.get_or_create(
            email=email,
            defaults={"first_name": first_name, "last_name": last_name}
        )

        refresh = RefreshToken.for_user(user)
        refresh['user_type'] = 'individual'

        return Response({
            "access": str(refresh.access_token),
            "refresh": str(refresh),
            "user_id": user.id,
            "type": "individual"
        })

    except Exception as e:
        import traceback
        print(traceback.format_exc())
        return Response({"error": str(e)}, status=status.HTTP_400_BAD_REQUEST)

# -----------------------------------------------------------------------------
# 🔹 BİREYSEL REGISTER
# -----------------------------------------------------------------------------
class RegisterView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        data = request.data
        email = data.get("email")
        password = data.get("password")
        company_id = data.get("company")  # frontend’den gelen

        if not email or not password or not company_id:
            return Response({"error": "E-posta, şifre ve firma gerekli."}, status=status.HTTP_400_BAD_REQUEST)

        if User.objects.filter(email=email).exists():
            return Response({"error": "Bu e-posta zaten kayıtlı."}, status=status.HTTP_400_BAD_REQUEST)

        try:
            company = Company.objects.get(id=company_id)
        except Company.DoesNotExist:
            return Response({"error": "Geçersiz firma seçimi."}, status=status.HTTP_400_BAD_REQUEST)

        user = User.objects.create_user(
            email=email,
            password=password,
            first_name=data.get("first_name", ""),
            last_name=data.get("last_name", ""),
            city=data.get("city", ""),
            district=data.get("district", ""),
            address=data.get("address", ""),
            phone_number=data.get("phone_number", ""),
            company=company,
            is_active=False
        )

        return Response({"message": "Bireysel kullanıcı başarıyla oluşturuldu."}, status=status.HTTP_201_CREATED)

# -----------------------------------------------------------------------------
# 🔹 BİREYSEL LOGIN
# -----------------------------------------------------------------------------
class CustomLoginView(APIView):
    permission_classes = [permissions.AllowAny]
    authentication_classes = []

    def post(self, request):
        from .firebase import firebase_auth  # 🔹 burayı ekle

        email = request.data.get("email")
        password = request.data.get("password")

        if not email or not password:
            return Response({"detail": "E-posta ve şifre gerekli."}, status=status.HTTP_400_BAD_REQUEST)

        # Kullanıcıyı al
        user = User.objects.filter(email=email).first()
        if not user:
            return Response({"detail": "Kullanıcı bulunamadı."}, status=status.HTTP_401_UNAUTHORIZED)

        # 🔹 Firebase’de doğrulama var mı kontrol et
        try:
            fb_user = firebase_auth.get_user_by_email(email)
            if fb_user.email_verified and not user.is_active:
                user.is_active = True
                user.save()
                print(f"✅ {email} Firebase doğrulandı, user aktif edildi.")
        except Exception as e:
            print(f"Firebase kontrol hatası: {e}")

        # 🔹 Kullanıcı hâlâ pasifse reddet
        if not user.is_active:
            return Response({"detail": "E-posta doğrulanmamış. Lütfen e-postanı kontrol et."},
                            status=status.HTTP_403_FORBIDDEN)

        # 🔹 Şifre kontrolü
        user = authenticate(email=email, password=password)
        if not user:
            return Response({"detail": "E-posta veya şifre hatalı."},
                            status=status.HTTP_401_UNAUTHORIZED)

        # 🔹 JWT token oluştur
        refresh = RefreshToken.for_user(user)

        company_data = None
        if user.company_id:
            company = Company.objects.filter(id=user.company_id).first()
            if company:
                company_data = {"id": company.id, "name": company.name}

        return Response({
            "access": str(refresh.access_token),
            "refresh": str(refresh),
            "user_id": user.id,
            "name": f"{user.first_name} {user.last_name}",
            "type": getattr(user, "user_type", "bireysel"),
            "company": company_data["id"] if company_data else None,
            "company_name": company_data["name"] if company_data else "",
        }, status=status.HTTP_200_OK)
# -----------------------------------------------------------------------------
# 🔹 KURUMSAL REGISTER
# -----------------------------------------------------------------------------
class CompanyRegisterView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        data = request.data
        username = data.get("username")
        password = data.get("password")
        name = data.get("name")
        tax_number = data.get("tax_number")

        if not username or not password or not name or not tax_number:
            return Response({"error": "Kullanıcı adı, şifre, firma adı ve vergi numarası gerekli."},
                            status=status.HTTP_400_BAD_REQUEST)

        if Company.objects.filter(tax_number=tax_number).exists():
            return Response({"error": "Bu vergi numarası zaten kayıtlı."}, status=status.HTTP_400_BAD_REQUEST)

        company = Company.objects.create(
            username=username,
            password=make_password(password),
            name=name,
            tax_number=tax_number,
            email=data.get("email", ""),
            phone=data.get("phone", ""),
            address=data.get("address", "")
        )

        return Response({"message": "Kurumsal firma başarıyla oluşturuldu."}, status=status.HTTP_201_CREATED)

# -----------------------------------------------------------------------------
# 🔹 KURUMSAL LOGIN
# -----------------------------------------------------------------------------
class CompanyLoginView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        username = request.data.get("username")
        password = request.data.get("password")

        if not username or not password:
            return Response({"error": "Kullanıcı adı ve şifre gerekli."}, status=status.HTTP_400_BAD_REQUEST)

        try:
            company = Company.objects.get(username=username)
        except Company.DoesNotExist:
            return Response({"error": "Firma bulunamadı."}, status=status.HTTP_404_NOT_FOUND)

        if not check_password(password, company.password):
            return Response({"error": "Şifre yanlış."}, status=status.HTTP_401_UNAUTHORIZED)

        refresh = RefreshToken.for_user(company)
        refresh['user_type'] = 'company'

        return Response({
            "access": str(refresh.access_token),
            "refresh": str(refresh),
            "company_id": company.id,
            "type": "company"
        })

# -----------------------------------------------------------------------------
# 🔹 PROFİL GÖRÜNTÜLEME
# -----------------------------------------------------------------------------
class ProfileView(APIView):
    permission_classes = [IsAuthenticated]
    authentication_classes = [CustomJWTAuthentication]

    def get(self, request):
        user = request.user

        # Wrapper varsa gerçek CompanyUser'ı al
        if isinstance(user, CompanyUserWrapper):
            user = user._user

        if isinstance(user, User):
            serializer = UserSerializer(user)
            data = serializer.data
            if hasattr(user, "company") and user.company:
                data["company_name"] = user.company.name
            return Response({"type": "bireysel", "data": data})

        elif isinstance(user, Company):
            serializer = CompanySerializer(user)
            return Response({"type": "firma", "data": serializer.data})

        elif isinstance(user, CompanyUser):
            serializer = CompanyUserSerializer(user)
            return Response({"type": "companyUser", "data": serializer.data})

        return Response({"error": "Profil bulunamadı."}, status=404)


# -----------------------------------------------------------------------------
# 🔹 PROFİL GÜNCELLEME
# -----------------------------------------------------------------------------
class UserUpdateView(APIView):
    permission_classes = [IsAuthenticated]
    authentication_classes = [CustomJWTAuthentication]

    def put(self, request, pk):
        user = request.user
        if user.pk != pk:
            return Response({"error": "Sadece kendi profilinizi güncelleyebilirsiniz."}, status=403)
        serializer = UserSerializer(user, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            return Response({"message": "Profil güncellendi.", "data": serializer.data})
        return Response(serializer.errors, status=400)


class CompanyUpdateView(APIView):
    permission_classes = [IsAuthenticated]
    authentication_classes = [CustomJWTAuthentication]

    def put(self, request, pk):
        token_data = request.auth or {}
        user_type = token_data.get('user_type', 'individual')

        if user_type != 'company':
            return Response({"error": "Bu endpoint sadece firmalar içindir."}, status=403)

        company = request.user
        serializer = CompanySerializer(company, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            return Response({"message": "Firma profili güncellendi.", "data": serializer.data})

        print("Serializer Errors:", serializer.errors)
        return Response(serializer.errors, status=400)

# -----------------------------------------------------------------------------
# 🔹 BRANCH CRUD (path tabanlı)
# -----------------------------------------------------------------------------
class BranchListCreateView(generics.ListCreateAPIView):
    serializer_class = BranchSerializer
    permission_classes = [IsAuthenticated]
    authentication_classes = [CustomJWTAuthentication]

    def get_queryset(self):
        user = self.request.user
        from .auth_backend import CompanyUserWrapper

        # Wrapper kontrolü
        if isinstance(user, CompanyUserWrapper):
            user = user._user

        # Şube personeli
        if isinstance(user, CompanyUser):
            return Branch.objects.filter(company=user.company)

        # Firma
        elif isinstance(user, Company):
            return Branch.objects.filter(company=user)

        # Bireysel kullanıcı
        elif isinstance(user, User) and user.company_id:
            return Branch.objects.filter(company=user.company)

        return Branch.objects.none()

    def perform_create(self, serializer):
        user = self.request.user
        from .auth_backend import CompanyUserWrapper
        if isinstance(user, CompanyUserWrapper):
            user = user._user

        if isinstance(user, Company):
            serializer.save(company=user)
        else:
            raise PermissionDenied("Sadece firma kullanıcıları şube ekleyebilir.")
    

    


class BranchDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset = Branch.objects.all()
    serializer_class = BranchSerializer
    permission_classes = [IsAuthenticated]
    authentication_classes = [CustomJWTAuthentication]

    def retrieve(self, request, *args, **kwargs):
        branch = self.get_object()
        branch_data = BranchSerializer(branch).data

        # Bu şubeye ait personelleri al
        users = CompanyUser.objects.filter(branch=branch)
        user_data = CompanyUserSerializer(users, many=True).data

        return Response({
            "branch": branch_data,
            "staff_count": len(user_data),
            "staff": user_data
        })


class BranchCreateView(generics.CreateAPIView):
    queryset = Branch.objects.all()
    serializer_class = BranchSerializer
    permission_classes = [permissions.IsAuthenticated]
    authentication_classes = [CustomJWTAuthentication]

    def perform_create(self, serializer):
        # Firma token’dan geliyor
        if hasattr(self.request.user, 'branches'):
            serializer.save(company=self.request.user)
        else:
            raise PermissionDenied("Sadece firma kullanıcıları şube ekleyebilir")




# -----------------------------------------------------------------------------
# 🔹 COMPANY USER CRUD (path tabanlı)
# -----------------------------------------------------------------------------



@api_view(['POST'])
@permission_classes([AllowAny])
def company_user_login(request):
    email = request.data.get("email")
    password = request.data.get("password")

    if not email or not password:
        return Response({"error": "Email ve şifre gerekli"}, status=400)

    try:
        user = CompanyUser.objects.get(email=email)
    except CompanyUser.DoesNotExist:
        return Response({"error": "Kullanıcı bulunamadı"}, status=401)

    if not check_password(password, user.password):
        return Response({"error": "Şifre hatalı"}, status=401)

    # SimpleJWT token
    refresh = RefreshToken.for_user(user)
    refresh['role'] = user.role
    refresh['branch_id'] = user.branch.id if user.branch else None
    refresh['company_id'] = user.company.id

    return Response({
        "access": str(refresh.access_token),
        "refresh": str(refresh),
        "user_id": user.id,
        "company_id": user.company.id,
        "branch_id": user.branch.id if user.branch else None,
        "branch_id": user.branch.id if user.branch else None,
        "branch_name": user.branch.name if user.branch else None,
        "name": f"{user.first_name} {user.last_name}",
        "role": user.role
    }, status=200)



class CompanyUserListCreateView(generics.ListCreateAPIView):
    serializer_class = CompanyUserSerializer
    permission_classes = [permissions.IsAuthenticated]
    authentication_classes = [CustomJWTAuthentication]

    def get_queryset(self):
        user = self.request.user

        # Eğer user Company ise
        if hasattr(user, 'users'):  # company.users ilişkisi var
            return CompanyUser.objects.filter(company=user)
        
        # Eğer user bireysel CompanyUser ise
        elif hasattr(user, 'company'):
            return CompanyUser.objects.filter(company=user.company)

        return CompanyUser.objects.none()

# ------------------ PERSONEL DETAY / GÜNCELLE / SİL ------------------
class CompanyUserDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = CompanyUserSerializer
    permission_classes = [permissions.IsAuthenticated]
    authentication_classes = [CustomJWTAuthentication]
    queryset = CompanyUser.objects.all()
# -----------------------------------------------------------------------------
# 🔹 ARAÇ / BAKIM / SİGORTA / MUAYENE VIEWSETLERİ
# -----------------------------------------------------------------------------
class VehicleViewSet(viewsets.ModelViewSet):
    serializer_class = VehicleSerializer
    permission_classes = [IsAuthenticated]
    authentication_classes = [CustomJWTAuthentication]

    def get_queryset(self):
        user = self.request.user
        from .auth_backend import CompanyUserWrapper

        print("🚗 Current user:", user)
        print("🚗 Type:", type(user))

        # Wrapper içindeyse unwrap et
        if isinstance(user, CompanyUserWrapper):
            user = user._user

        # 🔹 1. Şube personeli
        if isinstance(user, CompanyUser):
            if user.branch:
                return Vehicle.objects.filter(branch=user.branch)
            return Vehicle.objects.filter(company=user.company)

        # 🔹 2. Firma (Company)
        elif isinstance(user, Company):
            return Vehicle.objects.filter(company=user)

        # 🔹 3. Bireysel kullanıcı
        elif isinstance(user, User):
            return Vehicle.objects.filter(added_by_user=user)

        return Vehicle.objects.none()



class MaintenanceViewSet(viewsets.ModelViewSet):
    serializer_class = MaintenanceSerializer
    permission_classes = [IsAuthenticated]
    authentication_classes = [CustomJWTAuthentication]

    def get_queryset(self):
        user = self.request.user
        if isinstance(user, CompanyUserWrapper):
            user = user._user

        if isinstance(user, CompanyUser):
            if user.branch:
                return Maintenance.objects.filter(vehicle__branch=user.branch)
            return Maintenance.objects.filter(vehicle__company=user.company)

        elif isinstance(user, Company):
            return Maintenance.objects.filter(vehicle__company=user)

        elif isinstance(user, User):
            return Maintenance.objects.filter(vehicle__added_by_user=user)

        return Maintenance.objects.none()

    def perform_create(self, serializer):
        user = self.request.user
        if isinstance(user, CompanyUserWrapper):
            user = user._user

        if isinstance(user, (CompanyUser, Company, User)):
            serializer.save()
        else:
            raise PermissionDenied("Bakım ekleme yetkiniz yok.")


class InsuranceViewSet(viewsets.ModelViewSet):
    serializer_class = InsuranceSerializer
    permission_classes = [IsAuthenticated]
    authentication_classes = [CustomJWTAuthentication]

    def get_queryset(self):
        user = self.request.user
        from .auth_backend import CompanyUserWrapper

        if isinstance(user, CompanyUserWrapper):
            user = user._user

        if isinstance(user, CompanyUser):
            if user.branch:
                return Insurance.objects.filter(vehicle__branch=user.branch)
            return Insurance.objects.filter(vehicle__company=user.company)

        elif isinstance(user, Company):
            return Insurance.objects.filter(vehicle__company=user)

        elif isinstance(user, User):
            return Insurance.objects.filter(vehicle__added_by_user=user)

        return Insurance.objects.none()

class InspectionViewSet(viewsets.ModelViewSet):
    serializer_class = InspectionSerializer
    permission_classes = [IsAuthenticated]
    authentication_classes = [CustomJWTAuthentication]

    def get_queryset(self):
        user = self.request.user
        if isinstance(user, CompanyUserWrapper):
            user = user._user

        # 👇 Personel veya müdürse sadece bağlı olduğu şubenin araçlarını görebilir
        if isinstance(user, CompanyUser):
            if user.branch:
                return Inspection.objects.filter(vehicle__branch=user.branch)
            return Inspection.objects.filter(vehicle__company=user.company)

        # 👇 Firma admini tüm kendi araçlarını görebilir
        elif isinstance(user, Company):
            return Inspection.objects.filter(vehicle__company=user)

        # 👇 Bireysel kullanıcı sadece kendi eklediği araçların muayenelerini görür
        elif isinstance(user, User):
            return Inspection.objects.filter(vehicle__added_by_user=user)

        return Inspection.objects.none()

    def perform_create(self, serializer):
        user = self.request.user
        if isinstance(user, CompanyUserWrapper):
            user = user._user

        # 👇 Yetkisi olmayan biri ekleyemesin
        if not isinstance(user, (CompanyUser, Company, User)):
            raise PermissionDenied("Muayene ekleme yetkiniz yok.")

        vehicle_id = self.request.data.get("vehicle_id")
        if not vehicle_id:
            raise serializers.ValidationError({"vehicle_id": "Araç seçilmelidir."})

        try:
            vehicle = Vehicle.objects.get(id=vehicle_id)
        except Vehicle.DoesNotExist:
            raise serializers.ValidationError({"vehicle_id": "Araç bulunamadı."})

        # 👇 Eğer personel kendi şubesine ait olmayan araca muayene eklemeye çalışırsa
        if isinstance(user, CompanyUser) and user.role == "staff":
            if vehicle.branch != user.branch:
                raise PermissionDenied("Bu araca muayene ekleme yetkiniz yok.")

        serializer.save(vehicle=vehicle)

# -----------------------------------------------------------------------------
# 🔹 DASHBOARD
# -----------------------------------------------------------------------------
class DashboardView(APIView):
    permission_classes = [IsAuthenticated]
    authentication_classes = [CustomJWTAuthentication]

    def get(self, request):
        user = request.user

        # --- Kullanıcı tipine göre filtre ---
        if isinstance(user, Company):
            company = user
            vehicles = Vehicle.objects.filter(company=company)
            maintenances = Maintenance.objects.filter(vehicle__company=company)
            insurances = Insurance.objects.filter(vehicle__company=company)
            inspections = Inspection.objects.filter(vehicle__company=company)

        elif isinstance(user, CompanyUserWrapper):
            user = user._user
            branch = user.branch
            vehicles = Vehicle.objects.filter(branch=branch)
            maintenances = Maintenance.objects.filter(vehicle__branch=branch)
            insurances = Insurance.objects.filter(vehicle__branch=branch)
            inspections = Inspection.objects.filter(vehicle__branch=branch)

        else:
            return Response({"error": "Yetkili kullanıcı bulunamadı."}, status=403)

        # --- 1️⃣ Aylık bakım sayısı + ortalama maliyet ---
        monthly_stats = (
            maintenances.values("maintenance_date__month")
            .annotate(
                count=Count("id"),
                avg_cost=Avg("cost"),
            )
            .order_by("maintenance_date__month")
        )

        formatted_monthly = [
            {
                "month": datetime(2025, item["maintenance_date__month"], 1).strftime("%b"),
                "Bakım Sayısı": item["count"],
                "Ortalama Maliyet": round(item["avg_cost"] or 0, 2),
            }
            for item in monthly_stats
        ]

        # --- 2️⃣ Son 5 bakım kaydı ---
        last_maintenances = list(
            maintenances.order_by("-maintenance_date")
            .values("vehicle__plate", "description", "maintenance_date")[:5]
        )

        # --- 3️⃣ Yaklaşan sigorta & muayene uyarıları (15 gün) ---
        today = date.today()
        upcoming_inspections_list = list(
            inspections.filter(next_inspection_date__lte=today + timedelta(days=15))
            .values("vehicle__plate", "next_inspection_date")[:5]
        )
        upcoming_insurances_list = list(
            insurances.filter(end_date__lte=today + timedelta(days=15))
            .values("vehicle__plate", "end_date")[:5]
        )

        # --- 4️⃣ Genel istatistikler ---
        stats = {
            "total_vehicles": vehicles.count(),
            "total_maintenances": maintenances.count(),
            "total_insurances": insurances.count(),
            "total_inspections": inspections.count(),
        }

        # --- 5️⃣ Tüm veriyi döndür ---
        return Response({
            **stats,
            "monthly_stats": formatted_monthly,
            "last_maintenances": last_maintenances,
            "upcoming_inspections_list": upcoming_inspections_list,
            "upcoming_insurances_list": upcoming_insurances_list,
        })

class CompanyListView(APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        companies = Company.objects.all().values('id', 'name', 'tax_number')
        return Response(list(companies), status=status.HTTP_200_OK)
    
@api_view(['POST'])
@permission_classes([AllowAny])
def verify_firebase_email(request):
    """
    Kullanıcı e-posta doğrulamasını Firebase üzerinden tamamladıktan sonra
    frontend bu endpoint'e token ile gelir.
    """
    from .firebase import firebase_auth

    id_token = request.data.get("token")
    if not id_token:
        return Response({"error": "Token gerekli."}, status=status.HTTP_400_BAD_REQUEST)

    try:
        decoded = firebase_auth.verify_id_token(id_token)
        email = decoded.get("email")

        if not email:
            return Response({"error": "E-posta doğrulanamadı."}, status=status.HTTP_400_BAD_REQUEST)

        # Django User tablosunda bul
        user = User.objects.filter(email=email).first()
        if not user:
            return Response({"error": "Kullanıcı bulunamadı."}, status=status.HTTP_404_NOT_FOUND)

        # Kullanıcıyı aktif et
        user.is_active = True
        user.save()

        return Response({"message": "E-posta başarıyla doğrulandı."}, status=status.HTTP_200_OK)

    except Exception as e:
        import traceback
        print(traceback.format_exc())
        return Response({"error": str(e)}, status=status.HTTP_400_BAD_REQUEST)
OOB_CODE_STORE = {}



# =========================================================
def unwrap_user(user):
    """
    Wrapper → CompanyUser → Company gibi sarılmış kullanıcıları çöz.
    En sonunda saf CompanyUser veya Company döner.
    """
    while hasattr(user, "_user"):
        user = user._user
    return user

# =========================================================
# Task List ve Create
# =========================================================
class TaskListCreateView(generics.ListCreateAPIView):
    serializer_class = TaskSerializer
    permission_classes = [IsAuthenticated]
    authentication_classes = [CustomJWTAuthentication]

    def get_queryset(self):
        user = unwrap_user(self.request.user)

        if isinstance(user, Company):
            return Task.objects.filter(company=user)

        if hasattr(user, "role") and user.role == "manager":
            return Task.objects.filter(models.Q(assigned_by=user) | models.Q(assigned_to=user))

        if hasattr(user, "role") and user.role == "staff":
            return Task.objects.filter(assigned_to=user)

        return Task.objects.none()

    def perform_create(self, serializer):
        user = unwrap_user(self.request.user)

        assigned_to_id = self.request.data.get("assigned_to")
        if not assigned_to_id:
            raise ValidationError({"assigned_to": "Atanacak kişi seçilmelidir."})

        try:
            assigned_to = CompanyUser.objects.get(id=int(assigned_to_id))
        except CompanyUser.DoesNotExist:
            raise ValidationError({"assigned_to": "Kullanıcı bulunamadı."})

        save_kwargs = {
            "assigned_to": assigned_to,
            "company": assigned_to.company
        }

        # Firma görev veriyor
        if isinstance(user, Company):
            if assigned_to.role != "manager":
                raise PermissionDenied("Firma sadece şube müdürüne görev verebilir.")
            save_kwargs["assigned_by"] = None

        # Şube müdürü görev veriyor
        elif hasattr(user, "role") and user.role == "manager":
            if assigned_to.role != "staff":
                raise PermissionDenied("Şube müdürü sadece personele görev verebilir.")
            if assigned_to.branch != user.branch:
                raise PermissionDenied("Personel aynı şubede olmalıdır.")
            save_kwargs["assigned_by"] = user
            save_kwargs["company"] = user.company

        else:
            raise PermissionDenied("Görev atama yetkiniz yok.")

        serializer.save(**save_kwargs)

# =========================================================
# Task Detail (Retrieve, Update, Delete)
# =========================================================
class TaskDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset = Task.objects.all()
    serializer_class = TaskSerializer
    permission_classes = [IsAuthenticated]
    authentication_classes = [CustomJWTAuthentication]

    def get_queryset(self):
        user = unwrap_user(self.request.user)

        if isinstance(user, Company):
            return Task.objects.filter(company=user)

        if hasattr(user, "role") and user.role == "manager":
            return Task.objects.filter(models.Q(assigned_by=user) | models.Q(assigned_to=user))

        if hasattr(user, "role") and user.role == "staff":
            return Task.objects.filter(assigned_to=user)

        return Task.objects.none()

    def perform_update(self, serializer):
    # Eğer assigned_to yoksa mevcut instance'dan al
        assigned_to = serializer.validated_data.get("assigned_to", serializer.instance.assigned_to)
        assigned_by = serializer.validated_data.get("assigned_by", serializer.instance.assigned_by)
        company = serializer.validated_data.get("company", serializer.instance.company)

        serializer.save(
        assigned_to=assigned_to,
        assigned_by=assigned_by,
        company=company
        )

# =========================================================
# Atanabilir kullanıcılar
# =========================================================
class AssignableUsersView(generics.ListAPIView):
    serializer_class = CompanyUserSerializer
    authentication_classes = [CustomJWTAuthentication]
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        role = self.request.query_params.get("role")
        company_id = self.request.query_params.get("company_id")
        user = unwrap_user(self.request.user)

        if not role or not company_id:
            return CompanyUser.objects.none()

        qs = CompanyUser.objects.filter(company_id=company_id, role=role)

        # Firma → tüm şube müdürlerini al
        if isinstance(user, Company):
            return qs

        # Şube müdürü → sadece kendi şubesindeki personeller
        if hasattr(user, "role") and user.role == "manager":
            branch = getattr(user, "branch", None)
            if branch is None:
                return CompanyUser.objects.none()
            return qs.filter(branch=branch)

        # Personelin atanabilir yetkisi yok
        return CompanyUser.objects.none()