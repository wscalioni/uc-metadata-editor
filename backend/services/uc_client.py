"""Factory for a per-request Databricks Workspace client.

In production (Databricks Apps), the user's forwarded access token is used so every
UC call runs on-behalf-of the signed-in user. In local dev, the SDK falls back to
the default credential chain (env vars, CLI profile, or DEFAULT profile).
"""

from databricks.sdk import WorkspaceClient

from config import DATABRICKS_HOST, IS_DATABRICKS_APP


def for_user(access_token: str | None) -> WorkspaceClient:
    if IS_DATABRICKS_APP and access_token:
        return WorkspaceClient(host=DATABRICKS_HOST, token=access_token)
    return WorkspaceClient()
