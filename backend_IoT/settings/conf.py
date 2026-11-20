from decouple import config

SECRET_KEY = config('SECRET_KEY', cast=str)
ENV_ID = config('ENV_ID', cast=str)

REST_FRAMEWORK = {
    "DEFAULT_AUTHENTICATION_CLASSES": (
        "rest_framework_simplejwt.authentication.JWTAuthentication",
    ),
    "DEFAULT_SCHEMA_CLASS": "drf_spectacular.openapi.AutoSchema",
}

SPECTACULAR_SETTINGS = {
    "TITLE": "IoT Backend API",
    "DESCRIPTION": (
        "API documentation for IoT Blood Pressure and Pulse Monitoring System.\n\n"
        "Features:\n"
        "- **Auth**: Registration and JWT token generation (Bearer authentication).\n"
        "- **User Profile**: Current user profile and biometric data.\n"
        "- **User Management**: Staff/admin operations and user retrieval.\n"
        "- **Measurements**: Telemetry and raw sensor data from ESP8266 microcontrollers."
    ),
    "VERSION": "1.0.0",
    "SERVE_INCLUDE_SCHEMA": False,
    "COMPONENT_SPLIT_REQUEST": True,
    "SWAGGER_UI_SETTINGS": {
        "deepLinking": True,
        "persistAuthorization": True,
        "displayOperationId": False,
        "filter": True,
    },
    "TAGS": [
        {"name": "Auth", "description": "User registration and JWT token operations."},
        {"name": "User Profile", "description": "Current user profile and biometric data."},
        {"name": "User Management", "description": "Staff/admin operations and user management."},
        {"name": "Measurements", "description": "Blood pressure and pulse telemetry from IoT devices."},
    ],
}


# settings.py
DEEPSEEK_API_KEY = config("DEEPSEEK_API_KEY", "")
DEEPSEEK_BASE_URL = "https://api.deepseek.com"
DEEPSEEK_MODEL = "deepseek-chat"