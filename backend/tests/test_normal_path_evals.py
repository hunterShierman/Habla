import asyncio
import json
import re
from types import SimpleNamespace
from unittest.mock import AsyncMock, Mock

from app.scenarios import SCENARIOS
from evals.normal_paths import NORMAL_PATHS, Step
from evals.run_normal_paths import GOODBYE, collect_dialogue


def test_normal_paths_cover_current_catalog():
    assert set(NORMAL_PATHS) == {scenario.prompt_path.stem for scenario in SCENARIOS.values()}
    for steps in NORMAL_PATHS.values():
        assert steps
        for step in steps:
            assert step.learner.strip()
            for pattern in step.expected:
                re.compile(pattern)


def test_goodbye_recognizes_the_gift_shop_farewell_with_an_intensifier():
    assert GOODBYE.search("¡Muchas gracias por su compra y que le vaya muy bien!")


def spoken(text):
    return {"serverContent": {
        "outputTranscription": {"text": text},
        "modelTurn": {"parts": [{"inlineData": {"mimeType": "audio/pcm", "data": "AAA="}}]},
    }}


def collect(messages, steps=(Step("El miércoles, por favor.", ("miércoles",)),)):
    socket = SimpleNamespace(send=AsyncMock(), recv=AsyncMock(side_effect=map(json.dumps, messages)))
    report = {"issues": [], "transcript": [], "events": [], "usage": []}
    audio = Mock()
    asyncio.run(collect_dialogue(socket, steps, report, audio))
    return report, socket, audio


DONE = {"serverContent": {"turnComplete": True}}
END = {"toolCall": {"functionCalls": [{"id": "tool-1", "name": "end_scenario"}]}}


def test_normal_path_records_audio_transcript_and_goodbye():
    report, socket, audio = collect([
        spoken("Hola, ¿en qué le puedo ayudar?"), DONE,
        spoken("Queda para el miércoles. Hasta luego."), END,
        {"usageMetadata": {"totalTokenCount": 120}}, DONE,
    ])
    assert report["issues"] == []
    assert [turn["role"] for turn in report["transcript"]] == ["character", "learner", "character"]
    assert report["usage"] == [{"totalTokenCount": 120}]
    assert report["events"] == [{"turn": 1, "tool": "end_scenario", "after_audio": True}]
    assert audio.writeframesraw.call_count == 2
    sent = [json.loads(call.args[0]) for call in socket.send.await_args_list]
    assert sent[-1] == {"toolResponse": {"functionResponses": [
        {"id": "tool-1", "name": "end_scenario", "response": {"completed": True}},
    ]}}


def test_normal_path_flags_an_early_tool_call_and_audio_after_it():
    report, socket, _ = collect([END, spoken("Hola"), DONE])
    assert "Scenario ended before the final scripted turn." in report["issues"]
    assert "The closing tool call arrived before any closing audio." in report["issues"]
    assert "Character audio arrived after end_scenario." in report["issues"]
    assert socket.send.await_count == 2


def test_metro_accepts_oriente_and_can_close_without_optional_turn():
    report, _, _ = collect([
        spoken("Buenas tardes. ¿Adónde quiere llegar?"), DONE,
        spoken("Puede tomar el autobús de apoyo."), DONE,
        spoken("Exacto, salga por la salida oriente. El autobús lo deja a una cuadra del museo. Hasta luego."),
        END, DONE,
    ], NORMAL_PATHS["scenario-09"])
    assert report["issues"] == []


def test_metro_can_answer_a_final_question_before_ending():
    report, _, _ = collect([
        spoken("Buenas tardes. ¿Adónde quiere llegar?"), DONE,
        spoken("Puede tomar el autobús de apoyo."), DONE,
        spoken("Exacto, salida oriente, a una cuadra del museo. ¿Tiene alguna otra duda?"), DONE,
        spoken("De nada, hasta luego."), END, DONE,
    ], NORMAL_PATHS["scenario-09"])
    assert report["issues"] == []
    assert report["events"][0]["turn"] == 3


def test_laundry_requires_pickup_window_but_accepts_an_implied_day():
    for pickup, expected_issue_count in [
        ("Ya la puede llevar.", 1),
        ("Puede recogerla desde las tres de la tarde.", 0),
    ]:
        report, _, _ = collect([
            spoken("Buenas, cuénteme."), DONE, spoken(pickup), DONE,
            spoken("Aquí la espero a las cuatro. ¡Que tenga un feliz día!"), END, DONE,
        ], NORMAL_PATHS["scenario-13"])
        assert len(report["issues"]) == expected_issue_count


def test_theater_accepts_a_farewell_specific_to_the_scene():
    report, _, _ = collect([
        spoken("Buenas tardes, ¿en qué puedo ayudarle?"), DONE,
        spoken("Tengo dos grupos de tres para el viernes."), DONE,
        spoken("Puedo quitar la comisión. Quedaría en veinticuatro euros."), DONE,
        spoken("¿Prefiere pagar ahora o que se las guarde treinta minutos?"), DONE,
        spoken("Seis plazas juntas para el sábado a las seis, a veinticuatro euros. ¡Que disfruten de la función!"),
        END, DONE,
    ], NORMAL_PATHS["scenario-15"])
    assert report["issues"] == []
