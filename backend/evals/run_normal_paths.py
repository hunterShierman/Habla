"""Opt-in Gemini Live smoke tests. Run from backend with python -m evals.run_normal_paths."""

import argparse
import asyncio
import base64
import json
import re
import wave
from datetime import UTC, datetime
from pathlib import Path

import httpx
from websockets.asyncio.client import connect
from websockets.exceptions import WebSocketException

from app.errors import Unavailable
from app.integrations.gemini import mint_token, scenario_setup
from app.scenarios import SCENARIOS, Scenario
from app.settings import Settings
from evals.normal_paths import NORMAL_PATHS, Step


ENDPOINT = (
    "wss://generativelanguage.googleapis.com/ws/"
    "google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContentConstrained"
)
OPENING_CUE = "Empieza la conversación con el saludo indicado para este escenario."
GOODBYE = re.compile(
    r"adiós|hasta (luego|pronto|mañana|entonces|la próxima|el [a-z]+)|nos vemos|"
    r"que (?:le |te )?vaya (?:muy )?bien|que (?:tenga|tengas|pase|pases) (?:un|una|buen|feliz)|"
    r"feliz (día|tarde|noche)|cuídese|cuídate|buenas noches|chau|chao|"
    r"que disfrut(?:e|en|es) de la función",
    re.IGNORECASE,
)


async def send(socket, payload):
    await socket.send(json.dumps(payload, ensure_ascii=False))


async def receive(socket):
    message = json.loads(await socket.recv())
    if "goAway" in message:
        raise ConnectionError("Gemini asked to close the connection.")
    return message


async def collect_dialogue(socket, steps: tuple[Step, ...], report: dict, audio):
    ending_calls = []
    for turn_number, step in enumerate((Step(OPENING_CUE), *steps)):
        if turn_number:
            report["transcript"].append({"role": "learner", "text": step.learner})
        await send(socket, {"realtimeInput": {"text": step.learner}})
        chunks = []
        turn_audio = False
        record = {"role": "character", "text": ""}
        report["transcript"].append(record)

        while True:
            message = await receive(socket)
            if "usageMetadata" in message:
                report["usage"].append(message["usageMetadata"])
            content = message.get("serverContent", {})
            if content.get("interrupted"):
                report["issues"].append(f"Character turn {turn_number} was interrupted.")
            if text := content.get("outputTranscription", {}).get("text"):
                chunks.append(text)
                record["text"] = "".join(chunks).strip()
            for part in content.get("modelTurn", {}).get("parts", []):
                inline = part.get("inlineData", {})
                if inline.get("mimeType", "").startswith("audio/pcm"):
                    if ending_calls:
                        report["issues"].append("Character audio arrived after end_scenario.")
                    audio.writeframesraw(base64.b64decode(inline["data"]))
                    turn_audio = True
            responses = []
            for call in message.get("toolCall", {}).get("functionCalls", []):
                name = call["name"]
                call_id = call["id"]
                report["events"].append({"turn": turn_number, "tool": name, "after_audio": turn_audio})
                if name == "end_scenario":
                    ending_calls.append(call_id)
                    if not turn_audio:
                        report["issues"].append("The closing tool call arrived before any closing audio.")
                    response = {"completed": True}
                else:
                    report["issues"].append(f"Unexpected tool call: {name}.")
                    response = {"error": "Unknown tool"}
                responses.append({"id": call_id, "name": name, "response": response})
            if responses:
                await send(socket, {"toolResponse": {"functionResponses": responses}})
            for call_id in message.get("toolCallCancellation", {}).get("ids", []):
                if call_id in ending_calls:
                    report["issues"].append("Gemini canceled an end_scenario call.")
            if content.get("turnComplete"):
                break

        if not record["text"] or not turn_audio:
            report["issues"].append(f"Character turn {turn_number} is missing audio or a transcript.")
        for pattern in step.expected:
            if not re.search(pattern, record["text"], re.IGNORECASE):
                report["issues"].append(f"Character turn {turn_number} may be missing: {pattern}.")
        if ending_calls:
            if any(not remaining.optional for remaining in steps[turn_number:]):
                report["issues"].append("Scenario ended before the final scripted turn.")
            if not GOODBYE.search(record["text"]):
                report["issues"].append("No recognized goodbye in the closing transcript. Review the audio.")
            break

    if len(ending_calls) != 1:
        report["issues"].append(f"Expected one end_scenario call. Received {len(ending_calls)}.")


async def run_case(client, settings, scenario: Scenario, steps: tuple[Step, ...], directory: Path):
    report = {
        "scenario": scenario.prompt_path.stem, "title": scenario.title, "cefr": scenario.cefr_level,
        "transcript": [], "events": [], "issues": [], "usage": [],
    }
    try:
        setup = scenario_setup(scenario, settings.gemini_live_model)
        token = await mint_token(client, settings.gemini_api_key.get_secret_value(), setup, scenario.duration_seconds)
        async with asyncio.timeout(scenario.duration_seconds):
            async with connect(f"{ENDPOINT}?{httpx.QueryParams(access_token=token)}", open_timeout=15) as socket:
                await send(socket, {"setup": {"model": setup["model"]}})
                async with asyncio.timeout(15):
                    while "setupComplete" not in await receive(socket):
                        pass
                with wave.open(str(directory / f"{report['scenario']}.wav"), "wb") as audio:
                    audio.setparams((1, 2, 24_000, 0, "NONE", "not compressed"))
                    await collect_dialogue(socket, steps, report, audio)
    except (Unavailable, OSError, TimeoutError, WebSocketException, ValueError, KeyError) as error:
        # Exception details from the WebSocket may include the access token URL.
        report["transport_error"] = type(error).__name__
        report["issues"].append("Live connection or response failed. Check the provider and project quota.")
    finally:
        (directory / f"{report['scenario']}.json").write_text(
            json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8"
        )
    return report


async def run(scenarios, settings, directory):
    async with httpx.AsyncClient() as client:
        for scenario in scenarios:
            case = scenario.prompt_path.stem
            report = await run_case(client, settings, scenario, NORMAL_PATHS[case], directory)
            status = "REVIEW" if report["issues"] else "PASS"
            print(f"{status} {case}: {scenario.title}", flush=True)
            for issue in report["issues"]:
                print(f"  - {issue}")
            yield report
            if "transport_error" in report:
                print("Stopped after a transport failure to avoid spending quota on retries.")
                return


async def main():
    scenarios = {scenario.prompt_path.stem: scenario for scenario in SCENARIOS.values()}
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("cases", nargs="*", metavar="SCENARIO", help="e.g. scenario-01 scenario-07")
    parser.add_argument("--live", action="store_true", help="Make real Gemini Live API calls.")
    args = parser.parse_args()
    if set(scenarios) != set(NORMAL_PATHS):
        parser.error("The normal-path fixtures must cover exactly the playable catalog.")
    if unknown := set(args.cases) - scenarios.keys():
        parser.error(f"Unknown scenario(s): {', '.join(sorted(unknown))}")
    selected = [scenarios[case] for case in dict.fromkeys(args.cases or sorted(scenarios))]
    if not args.live:
        for scenario in selected:
            print(f"{scenario.prompt_path.stem} ({scenario.cefr_level}): {scenario.title}")
        print(f"{len(selected)} cases. Add --live to run them against Gemini.")
        return 0

    settings = Settings()
    if not settings.gemini_api_key:
        parser.error("Set HABLA_GEMINI_API_KEY in the environment or backend/.env.")
    directory = Path("eval-results.local") / datetime.now(UTC).strftime("%Y%m%dT%H%M%S%fZ")
    directory.mkdir(parents=True)
    print(f"Writing results to {directory}")
    reports = [report async for report in run(selected, settings, directory)]
    summary = {
        "model": settings.gemini_live_model, "selected": len(selected), "ran": len(reports),
        "passed": sum(not report["issues"] for report in reports),
        "review": [report["scenario"] for report in reports if report["issues"]],
        "pending": [scenario.prompt_path.stem for scenario in selected[len(reports):]],
    }
    print(json.dumps(summary, indent=2))
    (directory / "summary.json").write_text(json.dumps(summary, indent=2), encoding="utf-8")
    return int(summary["passed"] != len(selected))


if __name__ == "__main__":
    raise SystemExit(asyncio.run(main()))
