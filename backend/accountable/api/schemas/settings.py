"""Settings requests and responses."""

from accountable.api.schemas.common import RequestModel, ResponseModel, WholeNumber


class SettingsUpdate(RequestModel):
    """Changes to the settings. Only the values sent are changed.

    The defaults are never used; they allow leaving a value out, while ``null`` is refused.
    """

    salesperson_name: str = ""
    closed_deal_retention_days: WholeNumber = 0
    deal_reopening_days: WholeNumber = 0


class SettingsResponse(ResponseModel):
    """The settings in use."""

    salesperson_name: str
    closed_deal_retention_days: int
    deal_reopening_days: int
