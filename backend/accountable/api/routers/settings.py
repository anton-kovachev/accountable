"""``/api/settings``."""

from fastapi import APIRouter

from accountable.api.dependencies import ServicesDep
from accountable.api.schemas.settings import SettingsResponse, SettingsUpdate
from accountable.application.use_cases import settings
from accountable.domain.settings import Settings

router = APIRouter(prefix="/api/settings", tags=["settings"])


@router.get("", response_model=SettingsResponse)
def get_settings(services: ServicesDep) -> Settings:
    """The settings in use."""
    return settings.get_settings(services.unit_of_work)


@router.patch("", response_model=SettingsResponse)
def update_settings(services: ServicesDep, body: SettingsUpdate) -> Settings:
    """Change the settings."""
    return settings.update_settings(services.unit_of_work, body.model_dump(exclude_unset=True))
