
from django.contrib import admin
from django.conf import settings
from django.conf.urls.static import static
from django.urls import include, path

from .health import health_check

urlpatterns = [
    path('health/', health_check, name='health-check'),
    path('djnagoadmin/', admin.site.urls),
    path('api/', include('api.urls')),
    path('api/', include('accountsmgmt.urls')),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
