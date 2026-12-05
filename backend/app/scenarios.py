"""Repository catalog for playable scenarios."""

from dataclasses import dataclass
from pathlib import Path
from uuid import UUID

from app.feedback import CEFRLevel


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
        card_image="images/scenario-1.png",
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
}
