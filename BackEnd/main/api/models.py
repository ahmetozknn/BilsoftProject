from django.db import models
from django.contrib.auth.models import AbstractBaseUser, BaseUserManager, PermissionsMixin
from django.contrib.auth.hashers import make_password
from django.db import models
from django.utils import timezone

class CustomUserManager(BaseUserManager):
    def create_user(self, email, password=None, **extra_fields):
        if not email:
            raise ValueError("Email is required")
        email = self.normalize_email(email)
        user = self.model(email=email, **extra_fields)
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_superuser(self, email, password=None, **extra_fields):
        extra_fields.setdefault('is_staff', True)
        extra_fields.setdefault('is_superuser', True)
        return self.create_user(email, password, **extra_fields)





class Company(models.Model):
    # Firma giriş bilgileri
    username = models.CharField(max_length=50, unique=True)  
    password = models.CharField(max_length=128)  
    
    email=models.EmailField(max_length=128)
    name = models.CharField(max_length=100)
    tax_number = models.CharField(max_length=20, unique=True)  
    address = models.CharField(max_length=200)
    phone = models.CharField(max_length=20)
    created_at = models.DateTimeField(auto_now_add=True)

    @property
    def is_authenticated(self):
        return True

    def __str__(self):
        return f"{self.name} ({self.username})"


class Branch(models.Model):
    company = models.ForeignKey(Company, on_delete=models.CASCADE, related_name="branches")
    name = models.CharField(max_length=100)
    address = models.CharField(max_length=200)
    city = models.CharField(max_length=50)       
    district = models.CharField(max_length=50)  
    phone = models.CharField(max_length=20, blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.company.name} - {self.name}"


class CompanyUser(models.Model):
    first_name = models.CharField(max_length=64)
    last_name = models.CharField(max_length=64)
    password = models.CharField(max_length=128)
    email = models.EmailField(blank=True, null=True)
    role = models.CharField(
        max_length=50,
        choices=[
            ("admin", "Admin"),
            ("manager", "Şube Müdürü"),
            ("staff", "Personel"),
        ],
        default="staff"
    )
    company = models.ForeignKey("Company", on_delete=models.CASCADE, related_name="users")
    branch = models.ForeignKey("Branch", on_delete=models.SET_NULL, null=True, blank=True, related_name="users")
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        branch_info = self.branch.name if self.branch else "Genel"
        return f"{self.first_name} {self.last_name} - {self.company.name} ({branch_info})"

    # 🔹 kesin set_password ve check_password ekliyoruz
    def set_password(self, raw_password):
        self.password = make_password(raw_password)

    def check_password(self, raw_password):
        return check_password(raw_password, self.password)


class User(AbstractBaseUser, PermissionsMixin):
    email = models.EmailField(unique=True)
    password = models.CharField(max_length=128)
    first_name = models.CharField(max_length=50)
    last_name = models.CharField(max_length=50)
    city = models.CharField(max_length=50)
    district = models.CharField(max_length=50)
    address = models.CharField(max_length=200)
    phone_number = models.CharField(max_length=20)
    created_at = models.DateTimeField(auto_now_add=True)
    company = models.ForeignKey(Company, on_delete=models.SET_NULL, null=True, blank=True)

    is_active = models.BooleanField(default=True)
    is_staff = models.BooleanField(default=False)

    USERNAME_FIELD = 'email'
    REQUIRED_FIELDS = ['first_name', 'last_name']

    objects = CustomUserManager()

    def __str__(self):
        return f"{self.first_name} {self.last_name} ({self.email})"



class Vehicle(models.Model):
    plate = models.CharField(max_length=20)
    brand = models.CharField(max_length=50)
    model = models.CharField(max_length=50)
    current_km = models.IntegerField()
    active = models.BooleanField(default=True)
    branch = models.ForeignKey("Branch", on_delete=models.SET_NULL, null=True, blank=True, related_name="vehicles")
    fuel_type = models.CharField(max_length=20)
    company = models.ForeignKey(Company, on_delete=models.CASCADE, null=True, blank=True)
    year = models.IntegerField(null=True, blank=True)
    added_by_user = models.ForeignKey(User, on_delete=models.CASCADE, null=True, blank=True, default=1)


    def __str__(self):
        return self.plate



class Maintenance(models.Model):
    vehicle = models.ForeignKey(Vehicle, on_delete=models.CASCADE)
    maintenance_date = models.DateField()
    description = models.TextField()
    cost = models.DecimalField(max_digits=10, decimal_places=2)
    next_maintenance_date = models.DateField()

    def __str__(self):
        return f"Maintenance for {self.vehicle.plate} on {self.maintenance_date}"



class Inspection(models.Model):
    vehicle = models.ForeignKey(Vehicle, on_delete=models.CASCADE)
    inspection_date = models.DateField()
    result = models.CharField(max_length=50)
    notes = models.TextField(blank=True, null=True)
    next_inspection_date = models.DateField()
    result = models.CharField(max_length=50, blank=True, null=True)

    def __str__(self):
        return f"Inspection for {self.vehicle.plate} on {self.inspection_date}: {self.result}"



class Insurance(models.Model):
    vehicle = models.ForeignKey(Vehicle, on_delete=models.CASCADE)
    branch = models.ForeignKey("Branch", on_delete=models.CASCADE, related_name="insurances", null=True, blank=True)
    insurance_type = models.CharField(max_length=50)
    company_name = models.CharField(max_length=100)
    start_date = models.DateField()
    end_date = models.DateField()
    cost = models.DecimalField(max_digits=10, decimal_places=2)

    def __str__(self):
        return f"{self.insurance_type} insurance for {self.vehicle.plate} by {self.company_name}"


class Images(models.Model):
    vehicle = models.ForeignKey(Vehicle, on_delete=models.CASCADE)
    image_url = models.CharField(max_length=255)
    uploaded_at = models.DateTimeField(auto_now_add=True)
    is_primary = models.BooleanField(default=False)

    def __str__(self):
        return f"Image for {self.vehicle.plate} ({'Primary' if self.is_primary else 'Secondary'})"


class Notifications(models.Model):
    vehicle = models.ForeignKey(Vehicle, on_delete=models.CASCADE)
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    message = models.CharField(max_length=255)
    notification_type = models.CharField(max_length=50)
    notification_date = models.DateTimeField(auto_now_add=True)
    is_read = models.BooleanField(default=False)

    def __str__(self):
        return f"Notification for {self.user.email} about {self.vehicle.plate}"



class Documents(models.Model):
    vehicle = models.ForeignKey(Vehicle, on_delete=models.CASCADE)
    doc_type = models.CharField(max_length=50)
    doc_url = models.CharField(max_length=255)
    expiry_date = models.DateField()

    def __str__(self):
        return f"{self.doc_type} for {self.vehicle.plate}"


class Task(models.Model):
    company = models.ForeignKey(Company, on_delete=models.CASCADE, related_name="tasks")
    assigned_by = models.ForeignKey(
        CompanyUser,
        on_delete=models.CASCADE,
        related_name="assigned_tasks",
        null=True,       # ← burada null=True ekledik
        blank=True       # ← blank=True ekledik
    )
    assigned_to = models.ForeignKey(
        CompanyUser, on_delete=models.CASCADE, related_name="received_tasks"
    )
    title = models.CharField(max_length=255)
    description = models.TextField(blank=True, null=True)
    due_date = models.DateTimeField(blank=True, null=True)
    is_completed = models.BooleanField(default=False)
    created_at = models.DateTimeField(default=timezone.now)

    def __str__(self):
        return f"{self.title} → {self.assigned_to.first_name}"

    class Meta:
        ordering = ['-created_at']