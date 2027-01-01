"""Settings of the running application, read from the environment."""

import os
from collections.abc import Mapping
from dataclasses import dataclass
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[3]
APP_ORIGINS = ("http://localhost:3000", "http://127.0.0.1:3000")


@dataclass(frozen=True)
class Config:
    """Where the data is kept and which web pages may change it."""

    database_path: Path
    allowed_origins: frozenset[str]


def load_config(environ: Mapping[str, str] | None = None) -> Config:
    """Read the configuration.

    Args:
        environ: Environment variables; the process environment when left out.
            ``ACCOUNTABLE_DB_PATH`` moves the database, and ``ACCOUNTABLE_TEST_ORIGINS``
            (comma separated) adds the address of the app under test.

    Returns:
        The configuration to start with.
    """
    values = os.environ if environ is None else environ
    configured_path = values.get("ACCOUNTABLE_DB_PATH")
    database_path = REPO_ROOT / (configured_path or "data/accountable.db")
    test_origins = values.get("ACCOUNTABLE_TEST_ORIGINS", "")
    extra_origins = (origin.strip() for origin in test_origins.split(",") if origin.strip())
    return Config(
        database_path=database_path,
        allowed_origins=frozenset((*APP_ORIGINS, *extra_origins)),
    )
