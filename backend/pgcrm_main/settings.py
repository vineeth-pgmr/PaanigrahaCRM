
import os
from pathlib import Path

import dj_database_url
from django.core.exceptions import ImproperlyConfigured
from dotenv import load_dotenv

# Build paths inside the project like this: BASE_DIR / 'subdir'.
BASE_DIR = Path(__file__).resolve().parent.parent

PROJECT_ROOT = BASE_DIR.parent
for dotenv_path in [
    PROJECT_ROOT / '.env',
    PROJECT_ROOT / '.env.local',
    BASE_DIR / '.env',
    BASE_DIR / '.env.local',
]:
    if dotenv_path.is_file():
        load_dotenv(dotenv_path, override=True)


def env_bool(name, default=False):
    return os.environ.get(name, str(default)).strip().lower() in {'1', 'true', 'yes', 'on'}


def env_list(name, default=''):
    return [
        value.strip()
        for value in os.environ.get(name, default).split(',')
        if value.strip()
    ]


DEBUG = env_bool('DJANGO_DEBUG')
SECRET_KEY = os.environ.get('DJANGO_SECRET_KEY')
if not SECRET_KEY:
    raise ImproperlyConfigured('Set DJANGO_SECRET_KEY before starting Django.')

ALLOWED_HOSTS = env_list('DJANGO_ALLOWED_HOSTS')
if not DEBUG and not ALLOWED_HOSTS:
    raise ImproperlyConfigured(
        'Set DJANGO_ALLOWED_HOSTS before starting Django in production.'
    )


# Application definition

INSTALLED_APPS = [
    'django.contrib.admin',
    'django.contrib.auth',
    'django.contrib.contenttypes',
    'django.contrib.sessions',
    'django.contrib.messages',
    'django.contrib.staticfiles',
    'corsheaders',
    'rest_framework',
    'rest_framework_simplejwt',
    'pgcrm_main',
    'api',
    'accountsmgmt',
    'telegram_notifications',
    'notifications',
    'leavemgmt',
]

MIDDLEWARE = [
    'django.middleware.security.SecurityMiddleware',
    'whitenoise.middleware.WhiteNoiseMiddleware',
    'django.contrib.sessions.middleware.SessionMiddleware',
    'corsheaders.middleware.CorsMiddleware',
    'django.middleware.common.CommonMiddleware',
    'django.middleware.csrf.CsrfViewMiddleware',
    'django.contrib.auth.middleware.AuthenticationMiddleware',
    'django.contrib.messages.middleware.MessageMiddleware',
    'django.middleware.clickjacking.XFrameOptionsMiddleware',
]

ROOT_URLCONF = 'pgcrm_main.urls'

TEMPLATES = [
    {
        'BACKEND': 'django.template.backends.django.DjangoTemplates',
        'DIRS': [],
        'APP_DIRS': True,
        'OPTIONS': {
            'context_processors': [
                'django.template.context_processors.request',
                'django.contrib.auth.context_processors.auth',
                'django.contrib.messages.context_processors.messages',
            ],
        },
    },
]

WSGI_APPLICATION = 'pgcrm_main.wsgi.application'


# Database
# https://docs.djangoproject.com/en/6.1/ref/settings/#databases

import sys
IS_TESTING = 'test' in sys.argv
USE_SQLITE = env_bool('DJANGO_USE_SQLITE', False) or IS_TESTING

DATABASE_URL = os.environ.get('DATABASE_URL')
if DATABASE_URL and not USE_SQLITE:
    db_config = dj_database_url.parse(
        DATABASE_URL,
        conn_max_age=int(os.environ.get('DATABASE_CONN_MAX_AGE', '0')),
        conn_health_checks=True,
        ssl_require=env_bool('DATABASE_SSL_REQUIRE', True),
    )
    # External connection poolers (Supabase Supavisor / PgBouncer) in transaction mode
    db_config['DISABLE_SERVER_SIDE_CURSORS'] = True
    DATABASES = {
        'default': db_config
    }
elif DEBUG or USE_SQLITE:
    DATABASES = {
        'default': {
            'ENGINE': 'django.db.backends.sqlite3',
            'NAME': BASE_DIR / 'db.sqlite3',
        }
    }
else:
    raise ImproperlyConfigured('Set DATABASE_URL to a persistent production database.')

# Supabase settings
SUPABASE_URL = os.environ.get('SUPABASE_URL')
SUPABASE_PUBLISHABLE_KEY = os.environ.get('SUPABASE_PUBLISHABLE_KEY')
SUPABASE_SECRET_KEY = os.environ.get('SUPABASE_SECRET_KEY')
SUPABASE_JWKS_URL = os.environ.get('SUPABASE_JWKS_URL')


# Password validation
# https://docs.djangoproject.com/en/6.1/ref/settings/#auth-password-validators

AUTH_PASSWORD_VALIDATORS = [
    {
        'NAME': 'django.contrib.auth.password_validation.UserAttributeSimilarityValidator',
    },
    {
        'NAME': 'django.contrib.auth.password_validation.MinimumLengthValidator',
    },
    {
        'NAME': 'django.contrib.auth.password_validation.CommonPasswordValidator',
    },
    {
        'NAME': 'django.contrib.auth.password_validation.NumericPasswordValidator',
    },
]


# Internationalization
# https://docs.djangoproject.com/en/6.1/topics/i18n/

LANGUAGE_CODE = 'en-us'

TIME_ZONE = 'UTC'

USE_I18N = True

USE_TZ = True


# Static files (CSS, JavaScript, Images)
# https://docs.djangoproject.com/en/6.1/howto/static-files/

STATIC_URL = '/static/'
STATIC_ROOT = BASE_DIR / 'staticfiles'
NEON_STORAGE_ENV_VARS = (
    'AWS_ACCESS_KEY_ID',
    'AWS_SECRET_ACCESS_KEY',
    'AWS_ENDPOINT_URL_S3',
    'AWS_REGION',
)
NEON_STORAGE_VALUES = {
    name: os.environ.get(name)
    for name in NEON_STORAGE_ENV_VARS
}
NEON_STORAGE_CONFIGURED = all(NEON_STORAGE_VALUES.values())
if any(NEON_STORAGE_VALUES.values()) and not NEON_STORAGE_CONFIGURED:
    raise ImproperlyConfigured(
        'Set all Neon Object Storage environment variables or remove the partial configuration.'
    )
AWS_STORAGE_BUCKET_NAME = os.environ.get('AWS_STORAGE_BUCKET_NAME', 'assets')
AWS_S3_ENDPOINT_URL = os.environ.get('AWS_ENDPOINT_URL_S3')
AWS_S3_REGION_NAME = os.environ.get('AWS_REGION')
AWS_S3_ADDRESSING_STYLE = 'path'
AWS_S3_SIGNATURE_VERSION = 's3v4'
AWS_S3_FILE_OVERWRITE = False
STORAGES = {
    'default': {
        'BACKEND': (
            'storages.backends.s3.S3Storage'
            if NEON_STORAGE_CONFIGURED
            else 'django.core.files.storage.FileSystemStorage'
        ),
    },
    'staticfiles': {
        'BACKEND': 'whitenoise.storage.CompressedManifestStaticFilesStorage',
    },
}
MEDIA_URL = '/media/'
MEDIA_ROOT_ENV = os.environ.get('MEDIA_ROOT')
if not DEBUG and not NEON_STORAGE_CONFIGURED and not MEDIA_ROOT_ENV:
    raise ImproperlyConfigured(
        'Configure Neon Object Storage or set MEDIA_ROOT to persistent storage.'
    )
MEDIA_ROOT = Path(MEDIA_ROOT_ENV or BASE_DIR / 'media')

CORS_ALLOWED_ORIGINS = env_list(
    'CORS_ALLOWED_ORIGINS',
    'http://localhost:5173,http://127.0.0.1:5173',
)
CORS_ALLOWED_ORIGIN_REGEXES = [
    r"^https://.*\.onrender\.com$",
]
CSRF_TRUSTED_ORIGINS = env_list(
    'CSRF_TRUSTED_ORIGINS',
    'https://*.onrender.com',
)
SECURE_SSL_REDIRECT = env_bool('SECURE_SSL_REDIRECT', not DEBUG)
SESSION_COOKIE_SECURE = not DEBUG
CSRF_COOKIE_SECURE = not DEBUG
SECURE_PROXY_SSL_HEADER = ('HTTP_X_FORWARDED_PROTO', 'https')
SECURE_HSTS_SECONDS = int(
    os.environ.get('SECURE_HSTS_SECONDS', '0' if DEBUG else '31536000')
)
SECURE_HSTS_INCLUDE_SUBDOMAINS = env_bool('SECURE_HSTS_INCLUDE_SUBDOMAINS')
SECURE_HSTS_PRELOAD = env_bool('SECURE_HSTS_PRELOAD')

REST_FRAMEWORK = {
    'DEFAULT_AUTHENTICATION_CLASSES': [
        'rest_framework_simplejwt.authentication.JWTAuthentication',
    ],
    'DEFAULT_PERMISSION_CLASSES': [
        'rest_framework.permissions.IsAuthenticated',
    ],
}


# Email
# https://docs.djangoproject.com/en/6.1/topics/email/#topic-email-configuration

EMAIL_BACKEND = os.environ.get(
    'EMAIL_BACKEND',
    'django.core.mail.backends.console.EmailBackend',
)


# Telegram Notifications
# https://core.telegram.org/bots/api#sendmessage
TELEGRAM_BOT_TOKEN = os.environ.get('TELEGRAM_BOT_TOKEN', '').strip()
TELEGRAM_CHAT_ID = os.environ.get('TELEGRAM_CHAT_ID', '').strip()
TELEGRAM_NOTIFICATIONS_ENABLED = env_bool('TELEGRAM_NOTIFICATIONS_ENABLED', default=True)
DAILY_SUMMARY_CRON_KEY = os.environ.get('DAILY_SUMMARY_CRON_KEY', 'pgcrm_daily_summary_cron_secret').strip()
