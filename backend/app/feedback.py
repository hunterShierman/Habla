"""Validate transcript evidence and construct session feedback."""

from datetime import datetime
from uuid import UUID

from app.schemas.feedback import (
    CEFRLevel, WEIGHTS, CoachFeedback, DimensionRating, Dimensions, EvidenceTurn,
    SessionFeedback, calculate_score,
)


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
