"""Check scoring and rejection of unsupported coach output."""

from datetime import UTC, datetime
from uuid import uuid4

import pytest
from pydantic import ValidationError

from app.feedback import build_session_feedback, insufficient_feedback
from app.schemas.feedback import CoachFeedback, EvidenceTurn


def test_insufficient_evidence_and_round_half_up():
    feedback = insufficient_feedback()
    transcript = [EvidenceTurn(id="one", role="user", content="Un café, por favor.")]
    metadata = dict(session_id=uuid4(), assessment_cefr_level="B1", generated_at=datetime.now(UTC))
    result = build_session_feedback(feedback, [], **metadata)
    assert result.overall_score is None
    assert result.status == "insufficient_evidence"
    payload = feedback.model_dump()
    for dimension in payload["dimensions"].values():
        dimension.update(rating=3, evidence_turn_ids=["one"])
    payload["dimensions"]["grammar"]["rating"] = 1
    result = build_session_feedback(CoachFeedback.model_validate(payload), transcript, **metadata)
    assert result.overall_score == 63  # 62.5 rounds upward.
    assert result.status == "ready"


@pytest.mark.parametrize("rating", [True, "3", -1, 5])
def test_invalid_ratings(rating):
    payload = insufficient_feedback().model_dump()
    payload["dimensions"]["grammar"].update(rating=rating, evidence_turn_ids=["one"])
    with pytest.raises(ValidationError):
        CoachFeedback.model_validate(payload)


def test_requires_explicit_nullable_fields_and_known_versions():
    payload = insufficient_feedback().model_dump()
    del payload["strength"]
    with pytest.raises(ValidationError):
        CoachFeedback.model_validate(payload)
    payload = insufficient_feedback().model_dump()
    payload.update(schema_version="2.0", overall_score=100)
    with pytest.raises(ValidationError):
        CoachFeedback.model_validate(payload)


@pytest.mark.parametrize("role,quote", [("assistant", "Un café"), ("user", "Invented quote")])
def test_rejects_invented_or_partner_quotes(role, quote):
    payload = insufficient_feedback().model_dump()
    payload["strength"] = dict(dimension="grammar", turn_id="one", quote=quote,
                               explanation="A clear sentence.")
    with pytest.raises(ValueError, match="quotes"):
        build_session_feedback(
            CoachFeedback.model_validate(payload),
            [EvidenceTurn(id="one", role=role, content="Un café")],
            session_id=uuid4(), assessment_cefr_level="B1", generated_at=datetime.now(UTC),
        )


def test_json_schema_and_json_round_trip():
    schema = CoachFeedback.model_json_schema()
    assert schema["additionalProperties"] is False
    feedback = insufficient_feedback()
    assert CoachFeedback.model_validate_json(feedback.model_dump_json()) == feedback
