from django.urls import path
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView
from .views import (
    # --- AUTH ---
    RegisterView,
    google_login,
    CompanyRegisterView,
    CompanyLoginView,
    ProfileView,
    UserUpdateView,
    CompanyUpdateView,
    company_user_login,

    # --- DASHBOARD ---
    DashboardView,

    # --- BRANCH ---
    BranchListCreateView,
    BranchDetailView,
    BranchCreateView,
    get_cities,
    get_districts,

    # --- COMPANY USER ---
    CompanyUserListCreateView,
    CompanyUserDetailView,
    CompanyListView,
  verify_firebase_email,
    # --- VEHICLE / MAINTENANCE / INSURANCE / INSPECTION ---
    VehicleViewSet,
    MaintenanceViewSet,
    InsuranceViewSet,
    InspectionViewSet,
    CustomLoginView,
    TaskListCreateView,
    TaskDetailView,
    AssignableUsersView
    

)

urlpatterns = [
    # ---------------- AUTH ----------------
    path('login/', CustomLoginView.as_view(), name='custom_token_obtain_pair'),
    path("verify-firebase-email/", verify_firebase_email, name="verify_firebase_email"),
    path('token/refresh/', TokenRefreshView.as_view(), name='token_refresh'),
    
    path('register/', RegisterView.as_view(), name='register'),
    path('google-login/', google_login, name='google-login'),

    # ---------------- COMPANY ----------------
    path('company-register/', CompanyRegisterView.as_view(), name='company-register'),
    path('company-login/', CompanyLoginView.as_view(), name='company-login'),
    path('company-profile-update/<int:pk>/', CompanyUpdateView.as_view(), name='company-profile-update'),

    # ---------------- USER ----------------
    path('profile/', ProfileView.as_view(), name='profile'),
    path('user-profile-update/<int:pk>/', UserUpdateView.as_view(), name='user-profile-update'),

    # ---------------- DASHBOARD ----------------
    path('dashboard/', DashboardView.as_view(), name='dashboard'),

    # ---------------- BRANCH ----------------
    path('branches/', BranchListCreateView.as_view(), name='branch-list-create'),
    path('branches/create/', BranchCreateView.as_view(), name='branch-create'),
    path('branches/<int:pk>/', BranchDetailView.as_view(), name='branch-detail'),
    path('turkey/cities/', get_cities, name='get-cities'),
    path('turkey/districts/', get_districts, name='get-districts'),

    # ---------------- COMPANY USER ----------------
    path('company-users/', CompanyUserListCreateView.as_view(), name='companyuser-list-create'),
    path('company-users/<int:pk>/', CompanyUserDetailView.as_view(), name='companyuser-detail'),
    path('company-users-login/', company_user_login, name='companyuser-login'),
    path('companies/', CompanyListView.as_view(), name='company-list'),

    # ---------------- VEHICLE ----------------
    path('vehicles/', VehicleViewSet.as_view({'get': 'list', 'post': 'create'}), name='vehicle-list'),
    path('vehicles/<int:pk>/', VehicleViewSet.as_view({'get': 'retrieve', 'put': 'update', 'delete': 'destroy'}), name='vehicle-detail'),

    # ---------------- MAINTENANCE ----------------
    path('maintenances/', MaintenanceViewSet.as_view({'get': 'list', 'post': 'create'}), name='maintenance-list'),
    path('maintenances/<int:pk>/', MaintenanceViewSet.as_view({'get': 'retrieve', 'put': 'update', 'delete': 'destroy'}), name='maintenance-detail'),

    # ---------------- INSURANCE ----------------
    path('insurances/', InsuranceViewSet.as_view({'get': 'list', 'post': 'create'}), name='insurance-list'),
    path('insurances/<int:pk>/', InsuranceViewSet.as_view({'get': 'retrieve', 'put': 'update', 'delete': 'destroy'}), name='insurance-detail'),

    # ---------------- INSPECTION ----------------
    path('inspections/', InspectionViewSet.as_view({'get': 'list', 'post': 'create'}), name='inspection-list'),
    path('inspections/<int:pk>/', InspectionViewSet.as_view({'get': 'retrieve', 'put': 'update', 'delete': 'destroy'}), name='inspection-detail'),

       path("tasks/", TaskListCreateView.as_view(), name="task-list-create"),
      path("tasks/<int:pk>/", TaskDetailView.as_view(), name="task-detail"),
      path("users/assignable/", AssignableUsersView.as_view(), name="assignable-users"),
]
