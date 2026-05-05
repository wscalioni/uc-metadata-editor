from fastapi import APIRouter, Depends

from auth import CurrentUser, get_current_user

router = APIRouter(prefix="/api", tags=["health"])


@router.get("/health")
async def health(user: CurrentUser = Depends(get_current_user)):
    return {
        "status": "ok",
        "app": "uc-metadata-editor",
        "user": user.email,
        "obo_token_present": bool(user.access_token),
    }
