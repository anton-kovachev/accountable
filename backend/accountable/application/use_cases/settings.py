"""Read and change the settings."""

from collections.abc import Mapping
from dataclasses import replace
from typing import Any

from accountable.application.ports.unit_of_work import UnitOfWorkFactory
from accountable.application.use_cases.deal_common import current_settings
from accountable.domain.settings import Settings


def get_settings(unit_of_work: UnitOfWorkFactory) -> Settings:
    """The settings in use."""
    with unit_of_work() as work:
        return current_settings(work)


def update_settings(unit_of_work: UnitOfWorkFactory, changes: Mapping[str, Any]) -> Settings:
    """Change the given settings. Nothing stored is altered or removed by a period.

    Raises:
        InvalidError: When a value is not allowed.
    """
    with unit_of_work() as work:
        changed = replace(current_settings(work), **changes)
        changed.check()
        work.settings.save(changed)
        work.commit()
    return changed
