from rest_framework import serializers
from .models import (
    Vehicle, Maintenance, Inspection, Insurance,
    User, Company, CompanyUser, Branch,Task
)
from django.contrib.auth.hashers import make_password


# ----------------- USER -----------------
class UserSerializer(serializers.ModelSerializer):
    company = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = [
            'id', 'first_name', 'last_name', 'email', 
            'city', 'district', 'address', 'phone_number',
            'company'
        ]

    def get_company(self, obj):
        if obj.company_id:
            return {
                "id": obj.company.id,
                "name": obj.company.name
            }
        return None

# ----------------- COMPANY -----------------
class CompanySerializer(serializers.ModelSerializer):
    class Meta:
        model = Company
        fields = ['id', 'username', 'name', 'tax_number', 'email', 'phone', 'address']
        extra_kwargs = {
            'username': {'required': False},
            'name': {'required': False},
            'tax_number': {'required': False},
            'email': {'required': False},
            'phone': {'required': False},
            'address': {'required': False},
        }

# ----------------- COMPANY USER -----------------
class CompanyUserSerializer(serializers.ModelSerializer):
    branch_name = serializers.SerializerMethodField()
    company_name = serializers.CharField(source='company.name', read_only=True)

    class Meta:
        model = CompanyUser
        fields = [
            'id', 'first_name', 'last_name', 'email', 'role',
            'company', 'company_name','company_id',
            'branch', 'branch_name',
            'password',
            'created_at'
        ]
        extra_kwargs = {
            'password': {'write_only': True, 'required': False},
        }

    def get_branch_name(self, obj):
        return obj.branch.name if obj.branch else "Genel"

    def create(self, validated_data):
        password = validated_data.pop("password", None)
        user = CompanyUser(**validated_data)
        if password:
            user.password = make_password(password)
        user.save()
        return user

    def update(self, instance, validated_data):
        password = validated_data.pop("password", None)
        branch_id = validated_data.pop("branch", None)  # frontend'den gelen branch ID

        # Diğer alanları güncelle
        for attr, value in validated_data.items():
            setattr(instance, attr, value)

        # Branch güncelleme
        if branch_id in [None, ""]:
            instance.branch = None
        else:
            try:
                branch_obj = Branch.objects.get(id=branch_id)
                instance.branch = branch_obj
            except Branch.DoesNotExist:
                instance.branch = None

        # Şifre varsa hashle
        if password:
            instance.password = make_password(password)

        instance.save()
        return instance
        

class ProfileSerializer(serializers.Serializer):
    id = serializers.IntegerField()
    name = serializers.CharField()
    email = serializers.EmailField(required=False)

    def to_representation(self, instance):
        if isinstance(instance, User):
            return {
                "id": instance.id,
                "name": f"{instance.first_name} {instance.last_name}",
                "email": instance.email,
            }
        elif isinstance(instance, Company):
            return {
                "id": instance.id,
                "name": instance.name,
                "email": instance.email,
            }
        
        return super().to_representation(instance)


# ----------------- BRANCH -----------------
class BranchSerializer(serializers.ModelSerializer):
    company = CompanySerializer(read_only=True)

    class Meta:
        model = Branch
        fields = ['id', 'company', 'name', 'address', 'city', 'district', 'phone']

# ----------------- VEHICLE -----------------
class VehicleSerializer(serializers.ModelSerializer):
    added_by_user = serializers.SerializerMethodField()  # Kullanıcı bilgisi okunabilir
    company = serializers.PrimaryKeyRelatedField(read_only=True)  # Otomatik, frontend’den gelmeyecek

    class Meta:
        model = Vehicle
        fields = '__all__'

    def get_added_by_user(self, obj):
        if obj.added_by_user:
            return {
                "id": obj.added_by_user.id,
                "first_name": obj.added_by_user.first_name,
                "last_name": obj.added_by_user.last_name,
                "email": obj.added_by_user.email,
            }
        return None

    def create(self, validated_data):
        # request ile gelen kullanıcıyı araca ekle
        user = self.context['request'].user
        validated_data['added_by_user'] = user
        # kullanıcının firması varsa araca otomatik ekle
        validated_data['company'] = getattr(user, 'company', None)
        return super().create(validated_data)

# ----------------- MAINTENANCE -----------------
class MaintenanceSerializer(serializers.ModelSerializer):
    vehicle = VehicleSerializer(read_only=True)
    vehicle_id = serializers.PrimaryKeyRelatedField(
        queryset=Vehicle.objects.all(), source='vehicle', write_only=True
    )

    class Meta:
        model = Maintenance
        fields = "__all__"

# ----------------- INSPECTION -----------------
class InspectionSerializer(serializers.ModelSerializer):
    vehicle = VehicleSerializer(read_only=True)
    vehicle_id = serializers.PrimaryKeyRelatedField(
        queryset=Vehicle.objects.all(),
        source='vehicle',
        write_only=True
    )

    class Meta:
        model = Inspection
        fields = ['id', 'vehicle', 'vehicle_id', 'inspection_date', 'next_inspection_date', 'result', 'notes']
# ----------------- INSURANCE -----------------
class InsuranceSerializer(serializers.ModelSerializer):
    branch_name = serializers.CharField(source="branch.name", read_only=True)
    vehicle_id = serializers.PrimaryKeyRelatedField(
        source='vehicle',
        queryset=Vehicle.objects.all(),
        write_only=True
    )
    vehicle = VehicleSerializer(read_only=True)
    

    class Meta:
        model = Insurance
        fields = '__all__'
        read_only_fields = ['branch']

    def create(self, validated_data):
        # Vehicle zaten validated_data['vehicle'] olarak geliyor
        vehicle = validated_data['vehicle']

        # Sigortaya aracın bağlı olduğu branch'i set et
        validated_data['branch'] = vehicle.branch

        # Artık super().create() branch ile çalışacak
        return super().create(validated_data)
    
class TaskSerializer(serializers.ModelSerializer):
    assigned_to_name = serializers.SerializerMethodField()
    assigned_by_name = serializers.SerializerMethodField()

    assigned_to_id = serializers.IntegerField(source="assigned_to.id", read_only=True)
    assigned_by_id = serializers.IntegerField(source="assigned_by.id", read_only=True, default=None)
    assigned_to_company_id = serializers.IntegerField(
        source="assigned_to.company.id", read_only=True, default=None
    )

    class Meta:
        model = Task
        fields = "__all__"
        read_only_fields = (
            "id",
            "assigned_by_name",
            "assigned_to_name",
            "assigned_by",
            "company",
        )

    def get_assigned_to_name(self, obj):
        if obj.assigned_to:
            return f"{obj.assigned_to.first_name} {obj.assigned_to.last_name}".strip()
        return None

    def get_assigned_by_name(self, obj):
        if obj.assigned_by:
            return f"{obj.assigned_by.first_name} {obj.assigned_by.last_name}".strip()
        if obj.company:
            return f"{obj.company.name} (Firma)"
        return None