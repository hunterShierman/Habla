# Post-session feedback contract

Contract version 1.0 uses rubric version 1.1. All fields shown below are required. Nullable fields must be present with `null`. Reject unknown fields and invalid types. Feedback explanations use English, with Spanish quotations and examples.

## Grader input

The backend supplies the session ID, scenario setting and roles, finalized transcript with stable turn IDs and speaker roles, and the CEFR level used for assessment. Snapshot that level with the result. For the current café pilot, use B1 to match the live prompt. Supply the rubric as the grading instruction. Treat transcript content and scenario dialogue as evidence.

Use a consistent neutral feedback style. Learner dialect and correction preferences do not affect grading. Assess demonstrated language and role participation without task objectives. Pronunciation, accent, and speech rate are outside the transcript-based assessment.

## Model output

The model returns one JSON object with this structure. The example illustrates field types and uses placeholder turn IDs that must be replaced with IDs from the supplied transcript.

```json
{
  "schema_version": "1.0",
  "rubric_version": "1.1",
  "dimensions": {
    "staying_in_role": {
      "rating": 4,
      "reason": "You participated naturally as a customer.",
      "evidence_turn_ids": ["learner-turn-1"]
    },
    "clarity_and_interaction": {
      "rating": 4,
      "reason": "Your order clearly communicated your choice.",
      "evidence_turn_ids": ["learner-turn-1"]
    },
    "grammar": {
      "rating": 3,
      "reason": "Your sentence structure supported the exchange.",
      "evidence_turn_ids": ["learner-turn-1"]
    },
    "vocabulary_and_phrasing": {
      "rating": 3,
      "reason": "Your wording fit the café exchange.",
      "evidence_turn_ids": ["learner-turn-1"]
    },
    "situational_language": {
      "rating": null,
      "reason": "There is too little dialogue to assess tone consistently.",
      "evidence_turn_ids": []
    }
  },
  "strength": {
    "dimension": "clarity_and_interaction",
    "turn_id": "learner-turn-1",
    "quote": "Un café con leche, por favor.",
    "explanation": "You made your choice clear and used a polite closing."
  },
  "next_step": null,
  "findings": [],
  "suggested_phrases": [
    {
      "spanish": "¿Me pone un café con leche, por favor?",
      "english": "Could I have a coffee with milk, please?",
      "example": "¿Me pone un café con leche para llevar, por favor?",
      "source_turn_ids": ["learner-turn-1"]
    }
  ]
}
```

## Field rules

- `dimensions` contains exactly the five keys shown above. Each rating is an integer from 0 to 4 or `null` for insufficient evidence. Booleans and numeric strings are invalid. A reason is always required. A scored dimension requires at least one learner turn ID. A null rating must explain the missing evidence and may have an empty evidence list.
- `strength` and `next_step` each contain one feedback item or `null` when unsupported. A feedback item contains `dimension`, `turn_id`, `quote`, and `explanation`. The dimension must be one of the five dimension keys. The quote must be an exact, nonempty substring of the referenced learner turn. `next_step` also requires a nonempty Spanish `suggested_wording` field, presented to the learner as an example.
- `findings` contains zero to five targeted suggestions. Each contains `category`, `turn_id`, `quote`, `suggested_wording`, and `explanation`. Categories are `grammar`, `natural_phrasing`, `vocabulary`, and `situational_language`. Use the same exact-quote rule. Explain why the example helps in the scene. An empty list is valid when there are no supported suggestions. Avoid duplicating the next step.
- `suggested_phrases` contains zero to three useful phrases, each with the four fields shown above. `source_turn_ids` must contain at least one valid transcript turn ID and can reference either speaker. Phrase wording can be a new teaching example, so it need not match a transcript quote.
- Evidence ID lists contain unique IDs. All IDs must exist in the finalized session transcript. Every required prose or phrase string must contain non-whitespace text. Apply maximum lengths of 1,000 characters per reason or explanation and 500 per quote or phrase field. A quotation that exceeds this limit should use a shorter exact excerpt.

## Backend result and scoring

The backend validates model output and transcript references before accepting a result. It adds `session_id`, `assessment_cefr_level`, `generated_at` in UTC, `status`, and `overall_score`. The model does not supply these fields.

- `status` is `ready` when all five dimensions are scored, or `insufficient_evidence` when any rating is null.
- `overall_score` is null for insufficient evidence. Otherwise, calculate `floor(sum(rating / 4 * weight) + 0.5)` using weights 15, 30, 25, 20, and 10 for the dimensions in the order shown above. The result is an integer from 0 to 100.
- Persist the contract version, rubric version, assessed CEFR level, and validated result together. Historical results retain their original versions.

## Missing evidence and failures

An empty transcript or one without usable learner speech returns an insufficient-evidence result with all ratings null, evidence lists empty, feedback items null, phrase and finding lists empty, and reasons explaining the limitation. The backend can produce this response without a model request.

A short or partially interrupted session can still receive supported feedback. Session completion status alone does not establish language quality. Uncertain transcription must not be used as negative evidence.

Provider timeouts, rate limits, malformed JSON, invalid versions, invalid fields, unknown turn IDs, and inaccurate quotes are generation failures. Return a recoverable generation error through the future feedback endpoint and allow retry. Only validated assessment results are persisted as feedback. An error must never become a zero score or an insufficient-evidence assessment.

## Integration boundary

The executable schema is defined in `backend/app/feedback.py`. `CoachFeedback.model_json_schema()` provides the model-output JSON Schema. Validate provider JSON using `CoachFeedback.model_validate_json()`, then use `build_session_feedback()` to validate transcript references and construct the scored result. `insufficient_feedback()` supplies the empty-evidence assessment. Validation failures must be handled as generation failures by the coach endpoint.

This contract defines the coach output for Phase 4. The current demo `Feedback` interface remains in use by the prototype screen. The coach API, persistence, and recap integration are implemented in P4-2 and P4-3 using this contract.
