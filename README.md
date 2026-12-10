# Habla

## What Habla is

Habla is a Spanish speaking practice app for learners who already know some Spanish and want to feel more comfortable using it out loud. It puts you in everyday situations across the Spanish-speaking world, from ordering lunch at a café in Madrid to asking for a quieter hotel room in Medellín.

## Why I built it

Ask anyone who's ever tried to learn a new language, the hardest part is always learning to speak. This is because even after you learn the grammer, using it in real time is completly different.

When I started my Spanish minor in university three years ago, reading, writing, and listening came easy, but I struggled with speaking. To get comfortable speaking, I needed practice with other people, and even a basic conversation felt like a big leap. I had to translate their words, think of my response, and conjugate the verbs all while someone was waiting for me to respond. It felt like I made a mistake every other sentence, and when someone corrected me in the middle of a thought, I’d lose my train of thought and feel embarrassed to keep going. That made it harder to get the practice I needed to feel more confident.

To get over that, I started using Claude daily to roleplay everyday situations in Spanish. I could take my time, finish what I was trying to say, and ask for feedback that worked for me afterward. Doing it every day gave me the repetition I needed to get more comfortable speaking. Fast forward to today, and I can confidently speak Spanish in real-life situations.

I built Habla to give other Spanish learners the kind of practice that helped me. If you're somewhere between beginner and intermediate and still feel awkward speaking, you can pick a situation you'd actually run into, talk it through at your own pace, and get feedback afterward. The idea is to get enough practice that the next time you're in a real conversation, speaking feels more natural.

## How it works

1. **Pick a scenario.** Choose an everyday situation with a CEFR level that matches your Spanish.
2. **Speak out loud in Spanish.** An AI partner plays the other person and responds to what you say in real time.
3. **Review your feedback.** See what went well and get suggestions for clearer, more natural Spanish.

Learners can revisit past attempts, earn XP for completing conversations, and get bonus XP based on their feedback score. The practice dashboard shows their XP level and progress toward a weekly practice goal.

## Try it out

Click the link and select **Start speaking** to try Habla as a guest. [Open the live Habla demo](https://habla-guest.vercel.app)

## Tech stack

- **Frontend** — React, TypeScript, Vite, and Tailwind CSS.
- **Backend** — Python and FastAPI for session management and AI requests.
- **Voice and feedback** — Gemini Live for spoken conversations and Gemini for post-session feedback.
- **Accounts and storage** — Supabase Auth and Postgres for signed-in learners. The guest demo keeps practice history in the browser tab.
- **Hosting** — Separate frontend and backend projects on Vercel.

## Architecture

The C4 container diagram shows how Habla's browser app and FastAPI backend connect to Gemini, Supabase, and OpenFreeMap.

![Habla C4 container diagram showing the learner, web app, API, and external services](./c2%20diagram.svg)

## Live voice sessions

FastAPI requests a short-lived Gemini credential when the learner starts a conversation. The browser uses it to stream microphone audio to Gemini Live over a WebSocket and play the character's spoken replies as they arrive. The Gemini API key stays on the backend.

## Scenario design

Each [scenario prompt](./backend/system-prompts/scenarios) defines the setting, the characters' roles, the target CEFR level, and facts the AI partner should keep consistent, such as prices, availability, and times. It also guides how the partner responds to an unexpected request, helps a learner who gets stuck, and decides when the conversation is ready to end.

The prompts give learners practical decisions to talk through. At the theater, for example, a group needs six seats together, step-free access, and tickets within budget. Once they find seats that work, they can pay or ask the box office to hold them. The conversation can close in the same turn if the learner settles both decisions up front.

## How I built the city maps

I built the interactive city maps with MapLibre GL and used OpenFreeMap's Positron style as the base. I customized the colors for parks, water, buildings, and roads to fit Habla's design. Each city has a set of map bounds and coordinates for its scenario pins. Selecting a pin opens a preview with the scenario's title and difficulty, and learners can also browse the same scenarios as an itinerary.

## LLM judge

After a completed conversation, the backend sends the finalized transcript, scenario context, and target CEFR level to Gemini in a separate request. The judge uses a shared [scoring rubric](./backend/system-prompts/rubric.md) to rate five dimensions from 0 to 4: staying in role, clarity and interaction, grammar, vocabulary and phrasing, and situational language.

The judge returns structured feedback with reasons and references to the learner's transcript turns. The recap highlights a strength and a change to try next when the transcript supports them. The backend validates the response and calculates a weighted score out of 100 when all five dimensions have enough evidence. With a shorter exchange, learners can still get feedback on the skills they demonstrated. The judge works from the transcript, so it skips pronunciation, accent, and speech rate.

## How XP works

Finishing a conversation with at least two finalized learner turns earns **30 XP**. Learners can earn up to **20 bonus XP** based on their overall score from the LLM judge, bringing the total to **50 XP** for a single conversation.

| Feedback score | Bonus XP | Total XP |
| --- | ---: | ---: |
| 90–100 | 20 | 50 |
| 80–89 | 15 | 45 |
| 70–79 | 10 | 40 |
| 50–69 | 5 | 35 |
| Below 50 or no overall score | 0 | 30 |

XP adds up across completed conversations and determines your practice level. Each feedback score reflects your performance in that particular scenario.

## How practice streaks work

A day counts toward your streak when you complete at least one conversation that earns XP. Multiple qualifying conversations on the same day count as one streak day, and the app uses your local calendar to group them. Your streak stays active if you practiced yesterday, and earning XP today extends it. Your best streak is your longest run so far.

## Accounts and session history

Supabase Auth handles sign-in. For signed-in learners, Postgres stores practice history, transcripts, and feedback, with row-level security restricting access to each learner's own data. The live guest demo lets visitors practice without an account and keeps their history in the current browser tab.

Supabase pauses free projects after a period of low database activity. If the demo relied on Supabase, visitors could open the link and find that they couldn't start a conversation until I manually resumed the project. I wanted anyone to be able to try Habla right away while keeping hosting costs low, so I made the guest demo independent of Supabase and stored guest progress in the browser. Guests can refresh the page and pick up where they left off in the same tab. [Supabase project pausing](https://supabase.com/docs/guides/platform/free-project-pausing)
