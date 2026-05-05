"""Environment, logging, and feature-flag config."""

import logging
import os

from dotenv import load_dotenv

load_dotenv()

IS_DATABRICKS_APP = bool(os.environ.get("DATABRICKS_APP_NAME"))
ENVIRONMENT = os.environ.get("ENVIRONMENT", "development")
IS_PRODUCTION = ENVIRONMENT == "production"

DATABRICKS_HOST = os.environ.get("DATABRICKS_HOST", "")
DATABRICKS_CLIENT_ID = os.environ.get("DATABRICKS_CLIENT_ID", "")
DATABRICKS_CLIENT_SECRET = os.environ.get("DATABRICKS_CLIENT_SECRET", "")

WAREHOUSE_ID = os.environ.get("WAREHOUSE_ID", "")

ALLOWED_CATALOGS = [c.strip() for c in os.environ.get("ALLOWED_CATALOGS", "").split(",") if c.strip()]

LOG_LEVEL = logging.WARNING if IS_PRODUCTION else logging.DEBUG
logging.basicConfig(
    level=LOG_LEVEL,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger("uc-metadata-editor")
