"""The sample records. Dates are relative to the day of seeding; nothing else varies."""

from dataclasses import dataclass
from datetime import date, datetime, time, timedelta

from accountable.application.ports.clock import Clock
from accountable.application.ports.unit_of_work import UnitOfWork
from accountable.domain.activity import Activity, ActivityKind, ActivityType
from accountable.domain.contact import Contact, ContactStatus
from accountable.domain.deal import Deal
from accountable.domain.organization import Organization
from accountable.domain.settings import Settings
from accountable.domain.stage import (
    DEFAULT_PROBABILITIES,
    OPEN_STAGES,
    Stage,
    StageChange,
    moved_description,
    reopened_description,
)

SALESPERSON = "Sam Carter"

NEW, QUALIFIED, PROPOSAL, NEGOTIATION = OPEN_STAGES
WON, LOST = Stage.WON, Stage.LOST
LEAD, QUALIFIED_CONTACT, CUSTOMER = tuple(ContactStatus)
NOTE, CALL, EMAIL = tuple(ActivityType)


@dataclass(frozen=True)
class SamplePerson:
    first_name: str
    last_name: str
    occupation: str
    status: ContactStatus


@dataclass(frozen=True)
class SampleOrganization:
    name: str
    domain: str
    industry: str
    business_type: str
    address: str
    revenue_dollars: int
    employees: int
    notes: str
    people: tuple[SamplePerson, SamplePerson]


ORGANIZATIONS = (
    SampleOrganization(
        "Harbourline Logistics",
        "harbourline.example",
        "Logistics",
        "Private company",
        "14 Quayside Road, Portsmouth",
        18_400_000,
        140,
        "Runs two warehouses and a fleet of 45 vehicles.",
        (
            SamplePerson("Maria", "Lopez", "Operations director", CUSTOMER),
            SamplePerson("Tom", "Becker", "Warehouse manager", QUALIFIED_CONTACT),
        ),
    ),
    SampleOrganization(
        "Northfield Dental",
        "northfielddental.example",
        "Healthcare",
        "Partnership",
        "3 Northfield Parade, Leeds",
        2_100_000,
        24,
        "Three surgeries under one management team.",
        (
            SamplePerson("Hannah", "Osei", "Practice manager", CUSTOMER),
            SamplePerson("Ravi", "Shah", "Partner", LEAD),
        ),
    ),
    SampleOrganization(
        "Copperleaf Foods",
        "copperleaffoods.example",
        "Food and drink",
        "Private company",
        "Unit 7, Orchard Estate, Hereford",
        9_700_000,
        85,
        "Chilled food producer with its own delivery runs.",
        (
            SamplePerson("Gareth", "Price", "Production manager", CUSTOMER),
            SamplePerson("Elena", "Rossi", "Finance lead", QUALIFIED_CONTACT),
        ),
    ),
    SampleOrganization(
        "Vantage Build",
        "vantagebuild.example",
        "Construction",
        "Private company",
        "22 Foundry Lane, Sheffield",
        31_000_000,
        210,
        "Commercial construction across the north of England.",
        (
            SamplePerson("Daniel", "Okafor", "Commercial director", CUSTOMER),
            SamplePerson("Sophie", "Turner", "Safety officer", QUALIFIED_CONTACT),
        ),
    ),
    SampleOrganization(
        "Brightwater Energy",
        "brightwaterenergy.example",
        "Energy",
        "Public company",
        "1 Solar Way, Exeter",
        44_500_000,
        320,
        "Installs and maintains commercial solar arrays.",
        (
            SamplePerson("Amara", "Cole", "Head of innovation", QUALIFIED_CONTACT),
            SamplePerson("Felix", "Wagner", "Site engineer", LEAD),
        ),
    ),
    SampleOrganization(
        "Kestrel Legal",
        "kestrellegal.example",
        "Legal services",
        "Partnership",
        "8 Chancery Court, Bristol",
        6_300_000,
        48,
        "Moving offices this year.",
        (
            SamplePerson("Nadia", "Haddad", "Managing partner", QUALIFIED_CONTACT),
            SamplePerson("Oliver", "Grant", "Office manager", LEAD),
        ),
    ),
    SampleOrganization(
        "Alder & Finch",
        "alderandfinch.example",
        "Design",
        "Private company",
        "51 Printworks Street, Manchester",
        1_800_000,
        19,
        "Small design studio that buys licences each spring.",
        (
            SamplePerson("Chloe", "Finch", "Creative director", QUALIFIED_CONTACT),
            SamplePerson("Marcus", "Alder", "Studio manager", LEAD),
        ),
    ),
    SampleOrganization(
        "Summit Ridge Schools",
        "summitridge.example",
        "Education",
        "Public body",
        "Summit Ridge Campus, Carlisle",
        27_000_000,
        410,
        "A trust of six schools. Purchases go to the board each term.",
        (
            SamplePerson("Grace", "Mwangi", "Business manager", QUALIFIED_CONTACT),
            SamplePerson("Peter", "Novak", "IT lead", LEAD),
        ),
    ),
    SampleOrganization(
        "Tidewell Health",
        "tidewellhealth.example",
        "Healthcare",
        "Charity",
        "17 Estuary View, Plymouth",
        5_600_000,
        72,
        "Community clinics funded by grants and contracts.",
        (
            SamplePerson("Leila", "Karimi", "Clinic lead", QUALIFIED_CONTACT),
            SamplePerson("Ben", "Wright", "Procurement officer", LEAD),
        ),
    ),
    SampleOrganization(
        "Marlow Print Works",
        "marlowprint.example",
        "Printing",
        "Private company",
        "4 Riverside Mill, Marlow",
        3_200_000,
        33,
        "Family firm, second generation.",
        (
            SamplePerson("Isaac", "Marlow", "Owner", QUALIFIED_CONTACT),
            SamplePerson("Julia", "Kemp", "Production planner", LEAD),
        ),
    ),
    SampleOrganization(
        "Pinecrest Hotels",
        "pinecresthotels.example",
        "Hospitality",
        "Public company",
        "90 Lakeside Drive, Windermere",
        22_800_000,
        260,
        "Five hotels, each with its own front desk team.",
        (
            SamplePerson("Priya", "Nair", "General manager", CUSTOMER),
            SamplePerson("Samuel", "Ortiz", "Front office manager", QUALIFIED_CONTACT),
        ),
    ),
    SampleOrganization(
        "Oakhurst Motors",
        "oakhurstmotors.example",
        "Automotive",
        "Private company",
        "63 Station Approach, Reading",
        12_900_000,
        96,
        "Dealership group with a busy service department.",
        (
            SamplePerson("Kwame", "Mensah", "Service director", QUALIFIED_CONTACT),
            SamplePerson("Ruth", "Ellis", "Finance controller", CUSTOMER),
        ),
    ),
)


@dataclass(frozen=True)
class SampleDeal:
    """``path`` is the stage history as (stage, days before today)."""

    name: str
    organization: str
    value_dollars: int
    path: tuple[tuple[Stage, int], ...]
    closes_in: int = 0
    probability: int | None = None
    actual_dollars: int | None = None
    contact: int = 0


CURRENT_DEALS = (
    SampleDeal(
        "Warehouse scanner rollout",
        "Harbourline Logistics",
        18_000,
        ((NEW, 9),),
        closes_in=51,
        contact=1,
    ),
    SampleDeal(
        "Patient reminder system", "Northfield Dental", 9_500, ((NEW, 6),), closes_in=37, contact=1
    ),
    SampleDeal("Kitchen stock tracking", "Copperleaf Foods", 14_200, ((NEW, 4),), closes_in=72),
    SampleDeal(
        "Site safety training",
        "Vantage Build",
        7_800,
        ((NEW, 11),),
        closes_in=30,
        probability=20,
        contact=1,
    ),
    SampleDeal(
        "Solar monitoring pilot",
        "Brightwater Energy",
        32_000,
        ((NEW, 34), (QUALIFIED, 16)),
        closes_in=58,
    ),
    SampleDeal(
        "Document archive move",
        "Kestrel Legal",
        12_500,
        ((NEW, 55), (QUALIFIED, 40)),
        closes_in=-12,
    ),
    SampleDeal(
        "Design studio licences",
        "Alder & Finch",
        8_400,
        ((NEW, 21), (QUALIFIED, 8)),
        closes_in=23,
    ),
    SampleDeal(
        "District timetable platform",
        "Summit Ridge Schools",
        46_000,
        ((NEW, 70), (QUALIFIED, 49), (PROPOSAL, 18)),
        closes_in=32,
    ),
    SampleDeal(
        "Clinic intake forms",
        "Tidewell Health",
        21_500,
        ((NEW, 46), (QUALIFIED, 31), (PROPOSAL, 14)),
        closes_in=9,
        probability=60,
    ),
    SampleDeal(
        "Print shop job tracking",
        "Marlow Print Works",
        11_600,
        ((NEW, 80), (QUALIFIED, 61), (PROPOSAL, 44), (LOST, 25), (PROPOSAL, 7)),
        closes_in=16,
    ),
    SampleDeal(
        "Fleet route planning",
        "Harbourline Logistics",
        54_000,
        ((NEW, 66), (QUALIFIED, 45), (PROPOSAL, 22), (NEGOTIATION, 1)),
        closes_in=21,
        probability=80,
    ),
    SampleDeal(
        "Booking desk upgrade",
        "Pinecrest Hotels",
        38_000,
        ((NEW, 58), (QUALIFIED, 39), (PROPOSAL, 24), (NEGOTIATION, 10)),
        closes_in=13,
    ),
    SampleDeal(
        "Service bay scheduling",
        "Oakhurst Motors",
        27_500,
        ((NEW, 63), (PROPOSAL, 37), (NEGOTIATION, 19)),
        closes_in=-8,
    ),
    SampleDeal(
        "Support renewal",
        "Northfield Dental",
        12_000,
        ((NEW, 40), (QUALIFIED, 27), (PROPOSAL, 15), (NEGOTIATION, 6), (WON, 0)),
        actual_dollars=12_000,
    ),
    SampleDeal(
        "Tender response tool",
        "Vantage Build",
        31_000,
        ((NEW, 72), (QUALIFIED, 50), (PROPOSAL, 33), (NEGOTIATION, 20), (WON, 9)),
        actual_dollars=29_500,
    ),
    SampleDeal(
        "Cold room sensors",
        "Copperleaf Foods",
        24_500,
        ((NEW, 64), (PROPOSAL, 41), (NEGOTIATION, 28), (WON, 15)),
        actual_dollars=23_800,
    ),
    SampleDeal(
        "Staff rota app",
        "Tidewell Health",
        6_800,
        ((NEW, 45), (QUALIFIED, 29), (LOST, 13)),
        contact=1,
    ),
    SampleDeal(
        "Guest Wi-Fi refit",
        "Pinecrest Hotels",
        16_000,
        ((NEW, 57), (QUALIFIED, 42), (PROPOSAL, 30), (LOST, 21)),
        contact=1,
    ),
)

# Sales closed in earlier months: (months ago, day of month, name, organization, value, actual).
EARLIER_WINS = (
    (1, 9, "Loading bay screens", "Harbourline Logistics", 22_000, 21_400),
    (1, 18, "Payroll connector", "Kestrel Legal", 9_400, 9_400),
    (2, 12, "Room booking tablets", "Summit Ridge Schools", 31_000, 29_800),
    (3, 7, "Recall reminders", "Northfield Dental", 14_000, 13_300),
    (3, 21, "Stock audit service", "Copperleaf Foods", 16_500, 16_500),
    (4, 16, "Maintenance planner", "Brightwater Energy", 27_800, 26_900),
    (5, 6, "Key card refresh", "Pinecrest Hotels", 19_000, 18_200),
    (5, 14, "Proofing portal", "Marlow Print Works", 8_200, 8_200),
    (5, 23, "Parts ordering portal", "Oakhurst Motors", 12_000, 11_500),
    (6, 11, "Site diary app", "Vantage Build", 23_500, 23_500),
    (7, 8, "Donor records clean-up", "Tidewell Health", 15_600, 15_000),
    (7, 20, "Shift handover tool", "Harbourline Logistics", 28_000, 27_100),
    (8, 17, "Array performance reports", "Brightwater Energy", 41_000, 39_600),
    (9, 10, "Asset library", "Alder & Finch", 17_000, 16_400),
    (9, 24, "Parent messaging", "Summit Ridge Schools", 21_300, 20_900),
    (10, 13, "Traceability labels", "Copperleaf Foods", 26_400, 25_700),
    (10, 26, "Client intake portal", "Kestrel Legal", 13_900, 13_900),
    (11, 15, "Courtesy car diary", "Oakhurst Motors", 18_500, 18_000),
)

# Sales lost in earlier months: (months ago, day of month, name, organization, value, reached).
EARLIER_LOSSES = (
    (2, 19, "Drone survey add-on", "Vantage Build", 12_000, NEW),
    (3, 26, "Loyalty scheme", "Pinecrest Hotels", 22_000, QUALIFIED),
    (4, 5, "Packaging designer", "Marlow Print Works", 9_000, NEW),
    (6, 22, "Fleet tyre tracking", "Harbourline Logistics", 18_000, PROPOSAL),
    (8, 4, "Exam timetabling", "Summit Ridge Schools", 27_000, NEGOTIATION),
    (9, 27, "Telehealth trial", "Tidewell Health", 15_500, QUALIFIED),
)


@dataclass(frozen=True)
class SampleActivity:
    """``record`` names a deal or an organization; follow-up is in days from today."""

    days_ago: int
    type: ActivityType
    record: str
    description: str
    follow_up_in: int | None = None
    done: bool = False


DEAL_ACTIVITIES = (
    SampleActivity(0, CALL, "Booking desk upgrade", "Agreed a start date with Priya Nair."),
    SampleActivity(1, EMAIL, "Design studio licences", "Sent a quote with two licence options."),
    SampleActivity(2, CALL, "Clinic intake forms", "Confirm the demo time.", follow_up_in=0),
    SampleActivity(12, CALL, "Service bay scheduling", "Send revised terms.", follow_up_in=-8),
    SampleActivity(
        10, NOTE, "Document archive move", "Call about archive volumes.", follow_up_in=-2
    ),
    SampleActivity(
        5, EMAIL, "District timetable platform", "Walk through the proposal.", follow_up_in=5
    ),
    SampleActivity(3, CALL, "Solar monitoring pilot", "Check the pilot budget.", follow_up_in=7),
    SampleActivity(8, NOTE, "Warehouse scanner rollout", "Share a case study.", follow_up_in=12),
    SampleActivity(
        18, EMAIL, "Fleet route planning", "Sent the route mapping examples.", -16, done=True
    ),
    SampleActivity(2, NOTE, "Patient reminder system", "Wants to cut missed appointments."),
    SampleActivity(4, CALL, "Kitchen stock tracking", "Talked through how stock is counted today."),
    SampleActivity(9, EMAIL, "Site safety training", "Sent an outline of the training modules."),
)

ORGANIZATION_ACTIVITIES = (
    SampleActivity(7, NOTE, "Oakhurst Motors", "Finance wants quarterly billing."),
    SampleActivity(14, EMAIL, "Summit Ridge Schools", "Shared the draft rollout plan."),
    SampleActivity(20, CALL, "Harbourline Logistics", "Annual review booked for next quarter."),
    SampleActivity(26, NOTE, "Brightwater Energy", "New budget round opens next quarter."),
)

# One per contact, in turn, so that every contact has a timeline.
CONTACT_ACTIVITIES = (
    (CALL, "Introductory call about their plans for the year."),
    (EMAIL, "Sent the product overview."),
    (NOTE, "Prefers to be contacted in the morning."),
    (CALL, "Talked through current pain points."),
    (EMAIL, "Followed up with pricing questions answered."),
    (NOTE, "Met at the regional trade show."),
)


@dataclass(frozen=True)
class _Dates:
    clock: Clock
    today: date

    def ago(self, days: int) -> date:
        return self.today - timedelta(days=days)

    def days_since(self, months_ago: int, day: int) -> int:
        months = self.today.year * 12 + self.today.month - 1 - months_ago
        return (self.today - date(months // 12, months % 12 + 1, day)).days

    def moment(self, days_ago: int, hour: int = 9) -> datetime:
        # Midnight for today, so that nothing is ever recorded in the future.
        return self.clock.moment(self.ago(days_ago), time(hour if days_ago else 0))


def add_sample_data(work: UnitOfWork, clock: Clock) -> None:
    """Add the sample records and default settings to an empty database."""
    dates = _Dates(clock, clock.today())
    work.settings.save(Settings(salesperson_name=SALESPERSON))
    organizations, contacts = _add_organizations(work, dates)
    deals = _add_deals(work, dates, organizations, contacts)
    _add_activities(work, dates, organizations, contacts, deals)


def _add_organizations(
    work: UnitOfWork, dates: _Dates
) -> tuple[dict[str, Organization], dict[str, list[Contact]]]:
    organizations: dict[str, Organization] = {}
    contacts: dict[str, list[Contact]] = {}
    for index, sample in enumerate(ORGANIZATIONS):
        # Before the first of their deals.
        created = dates.moment(600 - index)
        organization = work.organizations.add(
            Organization(
                name=sample.name,
                address=sample.address,
                business_type=sample.business_type,
                website=f"https://www.{sample.domain}",
                industry=sample.industry,
                notes=sample.notes,
                average_revenue_5y_cents=sample.revenue_dollars * 100,
                average_employee_count_5y=sample.employees,
                created_at=created,
                updated_at=created,
            )
        )
        organizations[sample.name] = organization
        contacts[sample.name] = [
            work.contacts.add(
                Contact(
                    first_name=person.first_name,
                    last_name=person.last_name,
                    email=f"{person.first_name}.{person.last_name}@{sample.domain}".lower(),
                    phone=f"(555) 01{index * 2 + place:02d}",
                    occupation=person.occupation,
                    organization_id=organization.id,
                    status=person.status,
                    created_at=created,
                    updated_at=created,
                )
            )
            for place, person in enumerate(sample.people)
        ]
    return organizations, contacts


def _earlier_deals(dates: _Dates) -> list[SampleDeal]:
    deals = []
    for index, (months, day, name, organization, value, actual) in enumerate(EARLIER_WINS):
        closed = dates.days_since(months, day)
        # Some sales skip a stage, as real ones do.
        stages = [NEW, PROPOSAL, NEGOTIATION] if index % 3 == 0 else list(OPEN_STAGES)
        deals.append(
            SampleDeal(
                name,
                organization,
                value,
                _history(stages, WON, closed),
                actual_dollars=actual,
                contact=index % 2,
            )
        )
    for index, (months, day, name, organization, value, reached) in enumerate(EARLIER_LOSSES):
        closed = dates.days_since(months, day)
        stages = list(OPEN_STAGES[: OPEN_STAGES.index(reached) + 1])
        deals.append(
            SampleDeal(name, organization, value, _history(stages, LOST, closed), contact=index % 2)
        )
    return deals


def _history(stages: list[Stage], outcome: Stage, closed: int) -> tuple[tuple[Stage, int], ...]:
    """Stages reached at fortnightly steps, ending with the outcome on the closing day."""
    steps = [(stage, closed + 14 * (len(stages) - place)) for place, stage in enumerate(stages)]
    return (*steps, (outcome, closed))


def _add_deals(
    work: UnitOfWork,
    dates: _Dates,
    organizations: dict[str, Organization],
    contacts: dict[str, list[Contact]],
) -> dict[str, Deal]:
    deals: dict[str, Deal] = {}
    positions: dict[Stage, int] = dict.fromkeys(Stage, 0)
    for sample in (*CURRENT_DEALS, *_earlier_deals(dates)):
        stage, changed_days_ago = sample.path[-1]
        probability = sample.probability
        actual = sample.actual_dollars
        deal = work.deals.add(
            Deal(
                sale_name=sample.name,
                organization_id=organizations[sample.organization].id,
                main_contact_id=contacts[sample.organization][sample.contact].id,
                stage=stage,
                forecast_value_cents=sample.value_dollars * 100,
                probability=DEFAULT_PROBABILITIES[stage] if probability is None else probability,
                expected_close_date=(
                    dates.ago(-sample.closes_in) if stage.is_open else dates.ago(changed_days_ago)
                ),
                actual_close_date=None if stage.is_open else dates.ago(changed_days_ago),
                actual_value_cents=None if actual is None else actual * 100,
                pipeline_position=positions[stage],
                created_at=dates.moment(sample.path[0][1]),
                updated_at=dates.moment(changed_days_ago),
            )
        )
        positions[stage] += 1
        deals[sample.name] = deal
        _add_stage_history(work, dates, deal, sample.path)
    return deals


def _add_stage_history(
    work: UnitOfWork, dates: _Dates, deal: Deal, path: tuple[tuple[Stage, int], ...]
) -> None:
    previous: Stage | None = None
    for stage, days_ago in path:
        moment = dates.moment(days_ago)
        work.stage_history.add(
            StageChange(deal_id=deal.id, from_stage=previous, to_stage=stage, changed_at=moment)
        )
        if previous is not None:
            reopened = not previous.is_open
            describe = reopened_description if reopened else moved_description
            work.activities.add(
                Activity(
                    kind=ActivityKind.REOPENED if reopened else ActivityKind.STAGE_CHANGE,
                    salesperson_name=SALESPERSON,
                    deal_id=deal.id,
                    description=describe(previous, stage),
                    occurred_at=moment,
                    created_at=moment,
                    updated_at=moment,
                )
            )
        previous = stage


def _add_activities(
    work: UnitOfWork,
    dates: _Dates,
    organizations: dict[str, Organization],
    contacts: dict[str, list[Contact]],
    deals: dict[str, Deal],
) -> None:
    def add(
        sample: SampleActivity,
        *,
        organization_id: int | None = None,
        contact_id: int | None = None,
        deal_id: int | None = None,
    ) -> None:
        moment = dates.moment(sample.days_ago, hour=11)
        follow_up = sample.follow_up_in
        work.activities.add(
            Activity(
                kind=ActivityKind.USER,
                type=sample.type,
                salesperson_name=SALESPERSON,
                organization_id=organization_id,
                contact_id=contact_id,
                deal_id=deal_id,
                description=sample.description,
                occurred_at=moment,
                follow_up_date=None if follow_up is None else dates.ago(-follow_up),
                follow_up_done=sample.done,
                created_at=moment,
                updated_at=moment,
            )
        )

    for sample in DEAL_ACTIVITIES:
        add(sample, deal_id=deals[sample.record].id)
    for sample in ORGANIZATION_ACTIVITIES:
        add(sample, organization_id=organizations[sample.record].id)
    everyone = [contact for people in contacts.values() for contact in people]
    for index, contact in enumerate(everyone):
        activity_type, description = CONTACT_ACTIVITIES[index % len(CONTACT_ACTIVITIES)]
        sample = SampleActivity(4 + index * 3, activity_type, contact.full_name, description)
        add(sample, contact_id=contact.id)
