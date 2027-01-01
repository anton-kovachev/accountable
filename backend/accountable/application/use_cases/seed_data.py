"""Fill a new database with the sample data, or reset to it."""

from accountable.application.ports.clock import Clock
from accountable.application.ports.unit_of_work import UnitOfWorkFactory
from accountable.application.sample_data import add_sample_data


def seed_if_empty(unit_of_work: UnitOfWorkFactory, clock: Clock) -> bool:
    """Add the sample data to a new database.

    A database is new when it has no settings, as seeding always writes them.

    Returns:
        Whether the sample data was added.
    """
    with unit_of_work() as work:
        if work.settings.get() is not None:
            return False
        add_sample_data(work, clock)
        work.commit()
    return True


def reset_data(unit_of_work: UnitOfWorkFactory, clock: Clock) -> None:
    """Replace everything with the sample data and default settings, in one transaction."""
    with unit_of_work() as work:
        # Records that refer to others go first.
        work.activities.delete_all()
        work.stage_history.delete_all()
        work.deals.delete_all()
        work.contacts.delete_all()
        work.organizations.delete_all()
        work.settings.delete_all()
        add_sample_data(work, clock)
        work.commit()
