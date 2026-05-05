"""Browse Unity Catalog as a tree.

Phase 1: catalog listing only, via WorkspaceClient.catalogs.list() with the user's
forwarded access token. Future phases switch to information_schema queries through
a serverless SQL warehouse for richer filtering.
"""

from fastapi import APIRouter, Depends, HTTPException

from auth import CurrentUser, get_current_user
from config import ALLOWED_CATALOGS, logger
from services.uc_client import for_user

router = APIRouter(prefix="/api/browse", tags=["browse"])


@router.get("/catalogs")
def list_catalogs(user: CurrentUser = Depends(get_current_user)):
    """Return catalogs the signed-in user has access to.

    SDK calls are synchronous; FastAPI runs `def` handlers in a threadpool so
    they don't block the event loop.
    """
    w = for_user(user.access_token)
    try:
        catalogs = list(w.catalogs.list())
    except Exception as e:
        logger.exception("catalogs.list() failed for %s", user.email)
        raise HTTPException(status_code=502, detail=f"Unity Catalog read failed: {e}") from e

    items = [
        {
            "name": c.name,
            "owner": c.owner,
            "comment": c.comment,
            "catalog_type": getattr(c.catalog_type, "value", None) if c.catalog_type else None,
        }
        for c in catalogs
        if c.name and (not ALLOWED_CATALOGS or c.name in ALLOWED_CATALOGS)
    ]

    items.sort(key=lambda x: x["name"])

    return {
        "user": user.email,
        "obo_token_present": bool(user.access_token),
        "scope": ALLOWED_CATALOGS or "all",
        "count": len(items),
        "catalogs": items,
    }
