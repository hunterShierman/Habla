"""Versioned coaching output and evidence validation for the coach pass."""

from datetime import datetime
from typing import Annotated, Literal, Self
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, StringConstraints, model_validator

Text = Annotated[str, StringConstraints(min_length=1, max_length=1000, pattern=r"\S")]
PhraseText = Annotated[str, StringConstraints(min_length=1, max_length=500, pattern=r"\S")]
TurnId = Annotated[str, StringConstraints(min_length=1, pattern=r"\S")]
DimensionName = Literal[
    "staying_in_role", "clarity_and_interaction", "grammar",
    "vocabulary_and_phrasing", "situational_language",
]
CEFRLevel = Literal["A1", "A2", "B1", "B2", "C1", "C2"]
WEIGHTS = dict(zip(DimensionName.__args__, (15, 30, 25, 20, 10), strict=True))


class ContractModel(BaseModel):
    """Require exact field types and reject undeclared contract fields."""

    model_config = ConfigDict(extra="forbid", strict=True)


class DimensionRating(ContractModel):
    """Represent one rubric rating, its explanation, and supporting learner turns."""

    rating: Annotated[int, Field(ge=0, le=4)] | None
    reason: Text
    evidence_turn_ids: list[TurnId]

    @model_validator(mode="after")
    def validate_evidence(self) -> Self:
        """Require unique evidence IDs and evidence for every numeric rating."""
        if len(set(self.evidence_turn_ids)) != len(self.evidence_turn_ids):
            raise ValueError("Evidence IDs must be unique")
        if self.rating is not None and not self.evidence_turn_ids:
            raise ValueError("A rating requires learner evidence")
        return self


class Dimensions(ContractModel):
    """Require an assessment for each of the five rubric dimensions."""

    staying_in_role: DimensionRating
    clarity_and_interaction: DimensionRating
    grammar: DimensionRating
    vocabulary_and_phrasing: DimensionRating
    situational_language: DimensionRating


class FeedbackItem(ContractModel):
    """Tie a coaching observation to an exact quotation from a learner turn."""

    dimension: DimensionName
    turn_id: TurnId
    quote: PhraseText
    explanation: Text


class NextStep(FeedbackItem):
    """Pair an improvement suggestion with example Spanish wording."""

    suggested_wording: PhraseText


class Finding(ContractModel):
    """Describe a targeted language suggestion supported by a learner quotation."""

    category: Literal["grammar", "natural_phrasing", "vocabulary", "situational_language"]
    turn_id: TurnId
    quote: PhraseText
    suggested_wording: PhraseText
    explanation: Text


class SuggestedPhrase(ContractModel):
    """Provide a reusable Spanish phrase, translation, example, and source turns."""

    spanish: PhraseText
    english: PhraseText
    example: PhraseText
    source_turn_ids: Annotated[list[TurnId], Field(min_length=1)]

    @model_validator(mode="after")
    def unique_sources(self) -> Self:
        """Reject repeated transcript IDs within a phrase's source list."""
        if len(set(self.source_turn_ids)) != len(self.source_turn_ids):
            raise ValueError("Source IDs must be unique")
        return self


class CoachFeedback(ContractModel):
    """Define the versioned output accepted from the post-session grading model."""

    schema_version: Literal["1.0"]
    rubric_version: Literal["1.1"]
    dimensions: Dimensions
    strength: FeedbackItem | None
    next_step: NextStep | None
    findings: Annotated[list[Finding], Field(max_length=5)]
    suggested_phrases: Annotated[list[SuggestedPhrase], Field(max_length=3)]


class EvidenceTurn(ContractModel):
    """Supply the transcript fields needed to verify assessment evidence."""

    id: TurnId
    role: Literal["user", "assistant"]
    content: str


class SessionFeedback(CoachFeedback):
    """Attach session metadata and backend-calculated scoring to coach feedback."""

    session_id: UUID
    assessment_cefr_level: CEFRLevel
    generated_at: datetime
    status: Literal["ready", "insufficient_evidence"]
    overall_score: Annotated[int, Field(ge=0, le=100)] | None

    @model_validator(mode="after")
    def validate_result(self) -> Self:
        """Require a UTC timestamp and results consistent with dimension ratings."""
        if self.generated_at.utcoffset() is None or self.generated_at.utcoffset().total_seconds() != 0:
            raise ValueError("Generation timestamp must be UTC")
        score = calculate_score(self.dimensions)
        status = "ready" if score is not None else "insufficient_evidence"
        if self.overall_score != score or self.status != status:
            raise ValueError("Result must match the dimension ratings")
        return self


def calculate_score(dimensions: Dimensions) -> int | None:
    """Return the weighted score rounded half up, or None for missing ratings."""
    ratings = {name: getattr(dimensions, name).rating for name in WEIGHTS}
    if any(rating is None for rating in ratings.values()):
        return None
    # Integer arithmetic implements round-half-up without floating point drift.
    weighted = sum(ratings[name] * weight for name, weight in WEIGHTS.items())
    return (weighted + 2) // 4


def validate_transcript(feedback: CoachFeedback, transcript: list[EvidenceTurn]) -> None:
    """Reject invented evidence before a generated assessment can be accepted."""
    turns = {turn.id: turn for turn in transcript}
    if len(turns) != len(transcript):
        raise ValueError("Transcript IDs must be unique")
    for name in WEIGHTS:
        for turn_id in getattr(feedback.dimensions, name).evidence_turn_ids:
            if turn_id not in turns or turns[turn_id].role != "user":
                raise ValueError("Dimension evidence must reference learner turns")
    items = [item for item in (feedback.strength, feedback.next_step) if item is not None]
    for item in [*items, *feedback.findings]:
        turn = turns.get(item.turn_id)
        if turn is None or turn.role != "user" or item.quote not in turn.content:
            raise ValueError("Feedback quotes must match learner transcript text")
    for phrase in feedback.suggested_phrases:
        if any(turn_id not in turns for turn_id in phrase.source_turn_ids):
            raise ValueError("Phrase sources must exist in the transcript")


def build_session_feedback(
    feedback: CoachFeedback, transcript: list[EvidenceTurn], *, session_id: UUID,
    assessment_cefr_level: CEFRLevel, generated_at: datetime,
) -> SessionFeedback:
    """Verify transcript evidence and construct a scored session assessment."""
    validate_transcript(feedback, transcript)
    score = calculate_score(feedback.dimensions)
    return SessionFeedback(
        **feedback.model_dump(), session_id=session_id,
        assessment_cefr_level=assessment_cefr_level, generated_at=generated_at,
        status="ready" if score is not None else "insufficient_evidence",
        overall_score=score,
    )


def insufficient_feedback() -> CoachFeedback:
    """Construct the no-usable-learner-speech result without calling a provider."""
    return CoachFeedback(
        schema_version="1.0", rubric_version="1.1",
        dimensions=Dimensions(**{
            name: DimensionRating(rating=None, reason="No usable learner speech is available.",
                                  evidence_turn_ids=[])
            for name in WEIGHTS
        }),
        strength=None, next_step=None, findings=[], suggested_phrases=[],
    )
