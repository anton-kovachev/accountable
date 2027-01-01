"""BE-23: the dashboard through the API."""

from typing import Any

from fastapi.testclient import TestClient

from tests.api.test_deals_api import create
from tests.helpers import TODAY


def dashboard(client: TestClient) -> dict[str, Any]:
    response = client.get("/api/dashboard")
    assert response.status_code == 200, response.text
    found: dict[str, Any] = response.json()
    return found


def test_be23_a_won_deal_adds_to_this_month_and_a_cancelled_one_is_left_out(
    client: TestClient,
) -> None:
    before = dashboard(client)

    create(client, stage="won", forecast_value_cents=5_000, actual_value_cents=4_500)
    open_deal = create(client, forecast_value_cents=1_000)
    after = dashboard(client)

    changes = {
        name: after["headline"][name] - before["headline"][name] for name in before["headline"]
    }
    assert changes == {
        "open_value_cents": 1_000,
        "expected_revenue_cents": 500,
        "won_revenue_cents": 4_500,
        "won_count": 1,
    }
    assert len(after["months"]) == 12
    assert after["months"][-1] == {
        "month": TODAY.replace(day=1).isoformat(),
        "won_revenue_cents": after["headline"]["won_revenue_cents"],
        "won_count": after["headline"]["won_count"],
    }
    assert [step["stage"] for step in after["funnel"]] == [
        "new",
        "qualified",
        "proposal",
        "negotiation",
        "won",
    ]
    assert after["funnel"][0]["count"] == before["funnel"][0]["count"] + 2
    assert set(after["follow_ups"]) == {"overdue", "today", "upcoming"}
    assert set(after["lost"]) == {"count", "forecast_value_cents"}
    assert len(after["recent_activity"]) == 10

    assert client.post(f"/api/deals/{open_deal['id']}/cancel").status_code == 200

    headline = dashboard(client)["headline"]
    assert headline["open_value_cents"] == before["headline"]["open_value_cents"]
