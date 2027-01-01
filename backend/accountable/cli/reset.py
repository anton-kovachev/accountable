"""Reset the database to the sample data: ``npm run seed``."""

import argparse
import sys
from collections.abc import Callable, Sequence

from accountable.application.ports.clock import Clock
from accountable.application.use_cases.seed_data import reset_data
from accountable.infrastructure.clock import SystemClock
from accountable.infrastructure.config import load_config
from accountable.infrastructure.database import open_database, recreate_schema
from accountable.infrastructure.unit_of_work import unit_of_work_factory

QUESTION = "This replaces all your data with the sample data. Continue? [y/N] "


def confirmed(ask: Callable[[str], str]) -> bool:
    """Ask before replacing data; anything but yes means no."""
    try:
        answer = ask(QUESTION)
    except EOFError:
        return False
    return answer.strip().lower() in {"y", "yes"}


def main(
    argv: Sequence[str] | None = None,
    ask: Callable[[str], str] = input,
    clock: Clock | None = None,
) -> int:
    """Run the command.

    Args:
        argv: Command line arguments; ``--yes`` skips the question.
        ask: Reads the answer to the question.
        clock: Tells the time; the computer's clock when left out.

    Returns:
        The exit code.
    """
    parser = argparse.ArgumentParser(description="Reset Accountable to the sample data.")
    parser.add_argument("--yes", action="store_true", help="reset without asking")
    arguments = parser.parse_args(argv)
    if not arguments.yes and not confirmed(ask):
        print("Nothing was changed.")
        return 0

    engine = open_database(load_config().database_path)
    try:
        # Rebuilding the tables also brings an older database up to date.
        recreate_schema(engine)
        reset_data(unit_of_work_factory(engine), clock or SystemClock())
    finally:
        engine.dispose()
    print("The sample data has been restored.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
