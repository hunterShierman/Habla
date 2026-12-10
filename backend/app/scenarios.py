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
    background: str
    card_image: str
    category: str
    partner_name: str
    voice_name: str
    prompt_filename: str
    duration_seconds: int = 300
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
            "estimated_minutes": str((self.duration_seconds + 59) // 60), "featured": self.featured,
        }


CAFE_ID = UUID("4e29a1fd-b295-4a96-a742-7f871ba103f8")
CANTINA_ID = UUID("4d36fd9b-e352-4507-ad75-7f3930cb40e1")
OAXACA_MARKET_ID = UUID("4e24249e-b74c-415f-bb9f-ec55691b74ba")
MEDELLIN_RENTAL_ID = UUID("9b844aed-1282-4b62-8891-05c391979864")
SCENARIOS = {
    str(CAFE_ID): Scenario(
        id=CAFE_ID,
        title="Order lunch at a café",
        description="Order lunch for two within a shared budget.",
        introduction="You have €14 for lunch for two. You’d like a chicken sandwich, and your friend wants something vegetarian without onion. Ask the waiter what fits.",
        role_description="You're ordering lunch for yourself and a friend at a neighborhood café in Madrid.",
        city="Madrid, Spain",
        cefr_level="B1",
        background="scenario backgrounds/cafe background.jpg",
        card_image="scenario backgrounds/cafe background.jpg",
        category="Food & drink",
        partner_name="Waiter",
        voice_name="Kore",
        prompt_filename="scenario-01.md",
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
        background="scenario backgrounds/mexico city cantina.jpg",
        card_image="scenario backgrounds/mexico city cantina.jpg",
        category="Food & drink",
        partner_name="Dani",
        voice_name="Charon",
        prompt_filename="scenario-02.md",
    ),
    str(OAXACA_MARKET_ID): Scenario(
        id=OAXACA_MARKET_ID,
        title="A Gift That Has to Fit",
        description="Compare handmade gifts at an Oaxaca market and find one that fits in your carry-on.",
        introduction="You’re shopping for a gift at a craft stall in Oaxaca. Tell the vendor who it’s for, compare a few options, and decide what you’d like to take home.",
        role_description="You’re shopping for a gift with limited room in your carry-on.",
        city="Oaxaca, Mexico",
        cefr_level="A2",
        background="scenario backgrounds/mexcito street market.jpg",
        card_image="scenario backgrounds/mexcito street market.jpg",
        category="Out & about",
        partner_name="Marisol",
        voice_name="Aoede",
        prompt_filename="scenario-03.md",
    ),
    str(MEDELLIN_RENTAL_ID): Scenario(
        id=MEDELLIN_RENTAL_ID,
        title="The Keys Are Inside",
        description="Call your host after getting locked out and work out how to get back into your rental.",
        introduction="The door closed behind you and the keys are still inside. Call your host to explain what happened. Find out who can help and agree on a plan that works for you.",
        role_description="You’re locked out of your rental and calling the host from the building lobby.",
        city="Medellín, Colombia",
        cefr_level="B1",
        background="scenario backgrounds/bogota hotel lobby.jpg",
        card_image="scenario backgrounds/bogota hotel lobby.jpg",
        category="Travel",
        partner_name="Mateo",
        voice_name="Achird",
        prompt_filename="scenario-04.md",
    ),
    "4587a72c-5858-4941-8648-7726fae1997b": Scenario(
        id=UUID("4587a72c-5858-4941-8648-7726fae1997b"),
        title="The Wrong Size",
        description="Exchange a jacket or ask for a refund.",
        introduction="Your jacket doesn’t fit, and the shop has sold out of your color in the right size. Show your receipt, ask what’s available, and decide what to do.",
        role_description="You’re returning a jacket at a clothing shop in Barcelona.",
        city="Barcelona, Spain",
        cefr_level="A2",
        background="scenario backgrounds/the wrong size.jpg",
        card_image="scenario backgrounds/the wrong size.jpg",
        category="Shopping",
        partner_name="Clara",
        voice_name="Kore",
        prompt_filename="scenario-05.md",
    ),
    "b8f727ea-f9eb-4995-9acd-8e0233c87179": Scenario(
        id=UUID("b8f727ea-f9eb-4995-9acd-8e0233c87179"),
        title="The Last Two Seats",
        description="Compare theater seats and decide when to go.",
        introduction="You need two theater tickets. Tonight’s seats are in different rows. Ask what the view is like and decide whether to sit apart or come another night.",
        role_description="You’re buying two tickets at a theater in Barcelona.",
        city="Barcelona, Spain",
        cefr_level="B1",
        background="scenario backgrounds/the last two seats.jpg",
        card_image="scenario backgrounds/the last two seats.jpg",
        category="Out & about",
        partner_name="Pau",
        voice_name="Charon",
        prompt_filename="scenario-06.md",
    ),
    "f700664e-f480-4dc7-97b0-d367664a19a4": Scenario(
        id=UUID("f700664e-f480-4dc7-97b0-d367664a19a4"),
        title="Can We Move the Lesson?",
        description="Reschedule a class and confirm the new time.",
        introduction="Call your language school to explain why you can’t make your class. Compare two openings and confirm which one works for you.",
        role_description="You’re calling your language school in Barcelona to move a class.",
        city="Barcelona, Spain",
        cefr_level="A2",
        background="scenario backgrounds/can we move the lesson.jpg",
        card_image="scenario backgrounds/can we move the lesson.jpg",
        category="Everyday life",
        partner_name="Núria",
        voice_name="Aoede",
        prompt_filename="scenario-07.md",
    ),
    "e4a36353-b967-4072-83e1-ea2965412234": Scenario(
        id=UUID("e4a36353-b967-4072-83e1-ea2965412234"),
        title="Whose Order Is This?",
        description="Explain an order mix-up and check the replacement.",
        introduction="You got someone else’s tacos. Explain what you ordered, ask how the salsa is served, and check what you owe.",
        role_description="You’re sorting out a mix-up at a taquería in Mexico City.",
        city="Mexico City, Mexico",
        cefr_level="A2",
        background="scenario backgrounds/whose order is this.jpg",
        card_image="scenario backgrounds/whose order is this.jpg",
        category="Food & drink",
        partner_name="Luz",
        voice_name="Achird",
        prompt_filename="scenario-08.md",
    ),
    "2ff13b40-b26c-4682-b3bf-13c7976e8fd8": Scenario(
        id=UUID("2ff13b40-b26c-4682-b3bf-13c7976e8fd8"),
        title="The Metro Stop Is Closed",
        description="Find another route to the museum.",
        introduction="A station closure interrupts your trip. Ask an attendant about a bus and a walking route, then repeat back the directions you’ll use.",
        role_description="You’re asking a metro attendant how to get to the museum.",
        city="Mexico City, Mexico",
        cefr_level="B1",
        background="scenario backgrounds/the metro stop is closed.jpg",
        card_image="scenario backgrounds/the metro stop is closed.jpg",
        category="Travel",
        partner_name="Ernesto",
        voice_name="Charon",
        prompt_filename="scenario-09.md",
    ),
    "a9689b6c-5e85-4622-8099-1fe6f21d3a25": Scenario(
        id=UUID("a9689b6c-5e85-4622-8099-1fe6f21d3a25"),
        title="I Think I Left It in Your Car",
        description="Describe a missing bag and arrange to pick it up.",
        introduction="Call your driver and describe the bag you left behind. Explain where you were sitting, then agree on where and when to meet.",
        role_description="You’re calling your driver from a public pickup spot in Mexico City.",
        city="Mexico City, Mexico",
        cefr_level="B1",
        background="scenario backgrounds/i think i left it in your car.jpg",
        card_image="scenario backgrounds/i think i left it in your car.jpg",
        category="Travel",
        partner_name="Raúl",
        voice_name="Achird",
        prompt_filename="scenario-10.md",
    ),
    "3c3e98e8-74a6-4ba1-a977-000ab837eb64": Scenario(
        id=UUID("3c3e98e8-74a6-4ba1-a977-000ab837eb64"),
        title="Can I Join the Class?",
        description="Ask about a beginner tango class and book a spot.",
        introduction="Stop by a tango studio in San Telmo. Ask whether you need a partner, what shoes to wear, and whether there’s room tonight.",
        role_description="You’re visiting a tango studio in San Telmo.",
        city="Buenos Aires, Argentina",
        cefr_level="A2",
        background="scenario backgrounds/can i join the class.jpg",
        card_image="scenario backgrounds/can i join the class.jpg",
        category="Out & about",
        partner_name="Valentina",
        voice_name="Kore",
        prompt_filename="scenario-11.md",
    ),
    "cccc02aa-d048-4550-91c9-c84bfbac8208": Scenario(
        id=UUID("cccc02aa-d048-4550-91c9-c84bfbac8208"),
        title="A Dozen Empanadas",
        description="Plan a batch of empanadas for three people.",
        introduction="Scale down a recipe with your cooking instructor. Choose a filling everyone can eat and agree on who will bring the ingredients.",
        role_description="You’re planning a small batch at a cooking class in Buenos Aires.",
        city="Buenos Aires, Argentina",
        cefr_level="B1",
        background="scenario backgrounds/a dozen empanadas.jpg",
        card_image="scenario backgrounds/a dozen empanadas.jpg",
        category="Food & drink",
        partner_name="Julián",
        voice_name="Charon",
        prompt_filename="scenario-12.md",
    ),
    "9a14c8ba-1ebe-4ef6-b690-628a24e4a956": Scenario(
        id=UUID("9a14c8ba-1ebe-4ef6-b690-628a24e4a956"),
        title="This Isn’t My Laundry",
        description="Report a mix-up and arrange to collect your clothes.",
        introduction="The laundry bag you picked up belongs to someone else. Describe your clothes, check the receipt, and agree on when to return.",
        role_description="You’re bringing the wrong bag back to a laundry shop in Medellín.",
        city="Medellín, Colombia",
        cefr_level="A2",
        background="scenario backgrounds/this isn't my laundry.jpg",
        card_image="scenario backgrounds/this isn't my laundry.jpg",
        category="Everyday life",
        partner_name="Sandra",
        voice_name="Aoede",
        prompt_filename="scenario-13.md",
    ),
    "04ec162f-654f-4f66-9fb3-d588e221ddd6": Scenario(
        id=UUID("04ec162f-654f-4f66-9fb3-d588e221ddd6"),
        title="Could We Turn It Down a Little?",
        description="Ask a neighbor to lower the music and agree on a time.",
        introduction="Your neighbor’s music is keeping you awake. Explain when you need to get up, hear their plans, and work out a compromise.",
        role_description="You’re talking with your neighbor in your apartment hallway in Medellín.",
        city="Medellín, Colombia",
        cefr_level="B2",
        background="scenario backgrounds/could we turn it down a little.jpg",
        card_image="scenario backgrounds/could we turn it down a little.jpg",
        category="Everyday life",
        partner_name="Sebastián",
        voice_name="Achird",
        prompt_filename="scenario-14.md",
    ),
    "8723cc31-29ea-42a5-8f55-fc93dcdd6db1": Scenario(
        id=UUID("8723cc31-29ea-42a5-8f55-fc93dcdd6db1"),
        title="Can We Keep the Group Together?",
        description="Negotiate a theater booking for six within your budget.",
        introduction="You’re organizing a theater outing for six. One person needs step-free access, and the group has a budget. Compare what’s available and work out a booking that fits.",
        role_description="You’re organizing a group outing at a theater box office in Barcelona.",
        city="Barcelona, Spain",
        cefr_level="B2",
        background="scenario backgrounds/can we keep the group together.jpg",
        card_image="scenario backgrounds/can we keep the group together.jpg",
        category="Out & about",
        partner_name="Clara",
        voice_name="Aoede",
        prompt_filename="scenario-15.md",
    ),
    "5147fd2e-e4af-4a3c-8b43-a2be7c60e48f": Scenario(
        id=UUID("5147fd2e-e4af-4a3c-8b43-a2be7c60e48f"),
        title="Could We Move to a Quieter Room?",
        description="Explain a problem with your hotel room and negotiate a solution.",
        introduction="Work outside your hotel woke you up this morning. You have an early video call tomorrow. Explain what you need and see what the front desk can offer.",
        role_description="You’re a hotel guest speaking with the front desk in Medellín.",
        city="Medellín, Colombia",
        cefr_level="B2",
        background="scenario backgrounds/can we move to a quieter room.jpg",
        card_image="scenario backgrounds/can we move to a quieter room.jpg",
        category="Travel",
        partner_name="Camila",
        voice_name="Kore",
        prompt_filename="scenario-16.md",
    ),
}
