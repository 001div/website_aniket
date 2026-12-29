from django.urls import path

from . import views

urlpatterns = [
    path("login", views.LoginView.as_view()),
    path("mfa/setup", views.MfaSetupView.as_view()),
    path("mfa/activate", views.MfaActivateView.as_view()),
    path("mfa/verify", views.MfaVerifyView.as_view()),
    path("refresh", views.RefreshView.as_view()),
    path("logout", views.LogoutView.as_view()),
    path("password", views.ChangePasswordView.as_view()),
]
