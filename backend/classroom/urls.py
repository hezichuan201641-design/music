from django.http import JsonResponse
from django.urls import path

from . import views

urlpatterns = [
    path("api/health", lambda request: JsonResponse({"ok": True})),
    path("api/session", views.session),
    path("api/account/<str:action>", views.account),
    path("api/spaces/<int:space_id>", views.dashboard),
    path("api/spaces/<str:action>", views.spaces),
    path("api/spaces/<int:space_id>/codes", views.rotate),
    path("api/spaces/<int:space_id>/tasks", views.publish),
    path("api/tasks/<int:task_id>/submit", views.submit),
    path("api/works/<int:work_id>/<str:action>", views.review),
    path("api/files/<str:kind>/<int:pk>/annotations", views.annotations),
    path("api/files/<str:kind>/<int:pk>", views.files),
]
