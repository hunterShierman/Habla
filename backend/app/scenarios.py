"""Repository catalog for playable scenarios."""

from dataclasses import dataclass
from pathlib import Path
from uuid import UUID

from app.schemas.feedback import CEFRLevel


@dataclass(frozen=True)
class Scenario:
    id: UUID
    title: str
    description: str
    introduction: str
    role_description: str
    city: str
    cefr_level: CEFRLevel
    duration_seconds: int
    background: str
    card_image: str
    category: str
    partner_name: str
    voice_name: str
    prompt_filename: str
    estimated_minutes: str
    featured: bool = False

    @property
    def prompt_path(self) -> Path:
        return Path(__file__).resolve().parents[1] / "system-prompts" / "scenarios" / self.prompt_filename

    def public_metadata(self) -> dict:
        return {
            "id": self.id, "title": self.title, "description": self.description,
            "introduction": self.introduction, "role_description": self.role_description,
            "city": self.city, "cefr_level": self.cefr_level, "duration_seconds": self.duration_seconds,
            "background": self.background, "card_image": self.card_image, "category": self.category,
            "partner_name": self.partner_name,
            "estimated_minutes": self.estimated_minutes, "featured": self.featured,
        }


CAFE_ID = UUID("4e29a1fd-b295-4a96-a742-7f871ba103f8")
CANTINA_ID = UUID("4d36fd9b-e352-4507-ad75-7f3930cb40e1")
OAXACA_MARKET_ID = UUID("4e24249e-b74c-415f-bb9f-ec55691b74ba")
MEDELLIN_RENTAL_ID = UUID("9b844aed-1282-4b62-8891-05c391979864")
SCENARIOS = {
    str(CAFE_ID): Scenario(
        id=CAFE_ID,
        title="Order lunch at a café",
        description="Ask for a recommendation, check an ingredient, and place your order.",
        introduction="Step into a neighborhood café and chat with a friendly waiter. Order something you like and let the conversation unfold.",
        role_description="You're a customer at a neighborhood café in Madrid.",
        city="Madrid, Spain",
        cefr_level="B1",
        duration_seconds=300,
        background="scenario backgrounds/cafe background.jpg",
        card_image="scenario backgrounds/cafe background.jpg",
        category="Food & drink",
        partner_name="Waiter",
        voice_name="Kore",
        prompt_filename="scenario-01.md",
        estimated_minutes="5",
        featured=True,
    ),
    str(CANTINA_ID): Scenario(
        id=CANTINA_ID,
        title="One More Round?",
        description="Celebrate Dani’s new job and catch up over drinks in Mexico City.",
        introduction="Join your friend Dani at a neighborhood cantina to celebrate a new job at a law firm. Hear how Dani made the decision, then share what’s been going on in your own life.",
        role_description="You’re catching up with your friend Dani at a cantina in Mexico City.",
        city="Mexico City, Mexico",
        cefr_level="B1",
        duration_seconds=600,
        background="scenario backgrounds/mexico city cantina.jpg",
        card_image="scenario backgrounds/mexico city cantina.jpg",
        category="Food & drink",
        partner_name="Dani",
        voice_name="Charon",
        prompt_filename="scenario-02.md",
        estimated_minutes="8–10",
    ),
    str(OAXACA_MARKET_ID): Scenario(
        id=OAXACA_MARKET_ID,
        title="A Gift That Has to Fit",
        description="Compare handmade gifts at an Oaxaca market and find one that fits in your carry-on.",
        introduction="You’re shopping for a gift at a craft stall in Oaxaca. Tell the vendor who it’s for, compare a few options, and decide what you’d like to take home.",
        role_description="You’re shopping for a gift with limited room in your carry-on.",
        city="Oaxaca, Mexico",
        cefr_level="A2",
        duration_seconds=360,
        background="scenario backgrounds/mexcito street market.jpg",
        card_image="scenario backgrounds/mexcito street market.jpg",
        category="Out & about",
        partner_name="Marisol",
        voice_name="Aoede",
        prompt_filename="scenario-03.md",
        estimated_minutes="6",
    ),
    str(MEDELLIN_RENTAL_ID): Scenario(
        id=MEDELLIN_RENTAL_ID,
        title="The Keys Are Inside",
        description="Call your host after getting locked out and work out how to get back into your rental.",
        introduction="The door closed behind you and the keys are still inside. Call your host to explain what happened. Find out who can help and agree on a plan that works for you.",
        role_description="You’re locked out of your rental and calling the host from the building lobby.",
        city="Medellín, Colombia",
        cefr_level="B1",
        duration_seconds=480,
        background="scenario backgrounds/bogota hotel lobby.jpg",
        card_image="scenario backgrounds/bogota hotel lobby.jpg",
        category="Travel",
        partner_name="Mateo",
        voice_name="Achird",
        prompt_filename="scenario-04.md",
        estimated_minutes="8",
    ),
}
