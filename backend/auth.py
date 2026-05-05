"""User identity and on-behalf-of token extraction from Databricks Apps SSO headers."""

from dataclasses import dataclass

from fastapi import Request

from config import IS_DATABRICKS_APP, logger

LOCAL_DEV_USER = "local-dev@example.com"


@dataclass
class CurrentUser:
    email: str
    user_id: str
    display_name: str
    access_token: str | None = None


def get_current_user(request: Request) -> CurrentUser:
    if not IS_DATABRICKS_APP:
        return CurrentUser(
            email=LOCAL_DEV_USER,
            user_id="local-dev",
            display_name="Local Developer",
            access_token=None,
        )

    email = request.headers.get("x-forwarded-email", "")
    user_id = request.headers.get("x-forwarded-user", email)
    access_token = request.headers.get("x-forwarded-access-token")
    display_name = request.headers.get(
        "x-forwarded-preferred-username",
        email.split("@")[0] if email else "Unknown",
    )

    logger.debug("Authenticated user: %s (%s) — token present: %s", email, user_id, bool(access_token))

    return CurrentUser(
        email=email,
        user_id=user_id,
        display_name=display_name,
        access_token=access_token,
    )
