
from django.conf import settings
from django.contrib import admin
from django.urls import include, path, re_path
from django.views.static import serve

from .health import health_check

urlpatterns = [
    path('health/', health_check, name='health-check'),
    path('djnagoadmin/', admin.site.urls),
    path('api/', include('api.urls')),
    path('api/', include('accountsmgmt.urls')),
    path('api/', include('notifications.urls')),
    path('api/', include('leavemgmt.urls')),
    re_path(r'^media/(?P<path>.*)$', serve, {'document_root': settings.MEDIA_ROOT}),
]
