# عكاظ AI — Okaz AI

> History comes live: an AI news anchor that reports on historical events as if they were happening now.
> التاريخ يصير بثًا مباشرًا: مذيع ذكاء اصطناعي يغطي الأحداث التاريخية كأنها تحدث الآن.

**Live demo:** https://history-comes-live.lovable.app

## Features
- **AI coverage:** type any event and the app writes a news-style broadcast with guests who were at the event.
- **One anchor in every era:** the anchor's outfit is edited from a single master portrait, so his face stays the same in every broadcast.
- **Saudi voice:** HUMAIN Voice (Abdullah, Saudi dialect, news style), with an automatic fallback.
- **Talking video:** HeyGen Avatar 6 animates the lips and hands of the anchor and the guests.
- **Live mic call:** interrupt the anchor and ask him anything. He answers in white Saudi dialect, then picks the broadcast back up.
- **One-file export:** download the whole broadcast as a single video.
- **Flexible length:** from 15 seconds to 20 minutes.

## Architecture
```text
Prompt → Script (Lovable AI) → Outfit + guests (image edit)
       → Voice (HUMAIN) → Talking video (HeyGen) → Player / Export
Mic → /api/live relay → Lovable AI Live → HUMAIN voice reply
```

## Tech stack
TanStack Start · React · TypeScript · Tailwind CSS · Lovable AI Gateway · HUMAIN Voice · HeyGen Avatar 6 · WebRTC · MediaRecorder

## Run locally
```sh
git clone <repo-url>
cd okaz-ai
bun install
bun run dev
```
Create a `.env` file with:
```
HEYGEN_API_KEY=...
HUMAIN_API_KEY=...
LOVABLE_API_KEY=...
```

## Team
- **Innovator:** Faisal Al Khater
- **Team members:** Wajan Ashour · Albatool Alosaimi · Raghad Abdulsalam · Taleen Mogri

Built for MIB 2027 Demo Day.
