<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules
- AI calls live in `src/lib/coverage.server.ts` and are exposed only via `src/lib/coverage.functions.ts` server functions — keeps the Gateway SDK and key server-side.
- The coverage JSON contract is defined once in `src/lib/coverage.ts` (zod + strict JSON schema mirror); change both together so model output stays parseable.
- Scene backgrounds are keyed by `SceneId` in `src/lib/scenes.ts`; the model picks a scene from that enum, so adding a scene means adding an image and extending the enum.
- The app is Arabic RTL (`<html lang="ar" dir="rtl">`) with a dark-only theme in `src/styles.css`; no light mode.
- The anchor's identity is one master portrait (`src/lib/anchor-face.server.ts` for edits, `src/assets/anchor-master.jpg.asset.json` for display); era looks are always image edits of that master, never fresh generations — keeps the same face across broadcasts.
- Studio requires ready voice, outfit, anchor video and scheduled guest videos before playback or export; errors and timeout stay visible instead of silently playing still portraits.
- Live mic calls go browser → `/api/live` relay (`src/lib/live-relay.server.ts`, wired in `src/server.ts` and `live-vite-plugin.ts`) → Gateway Live; deep history questions are delegated to the Responses model there — keeps the key server-side and the socket open for the whole call. The Live voice is muted in studio; reply transcript is re-spoken sentence by sentence through `generateVoice` (HUMAIN first) so the call sounds like the broadcast anchor.
- Browser checks live in `e2e/*.py` (Playwright, run against the dev server); lip-sync smoothing in `use-mouth-sync.ts` must stay frame-rate independent so the check and slow phones behave alike.
- HeyGen jobs share one Studio queue, finishing the anchor before scheduled guests; a broadcast captures its duration for the existing guest credit cap so changing the picker cannot change pending spending. CSS lip sync remains for previews and live calls.
- Keep Avatar 6 requests at its supported 1080p resolution for both anchors and guests — 720p is rejected before video generation starts.
- Propagate permanent HeyGen failures and portrait/voice failures into Studio's visible error state; start anchor jobs only with a ready outfit — prevents hidden preparation stalls and wasted video credit.
- Broadcast voice is HUMAIN Voice first (`src/lib/humain.server.ts`, `HUMAIN_API_KEY`, Saudi male voice mul_abdullah, [news] style), falling back to the Gateway TTS in `createVoice` — native Saudi dialect, and the broadcast never breaks if HUMAIN is down.
- Guest answers become HeyGen clips per guest segment (studio slices that segment from the voice WAV with `segmentWeights` + `sliceWav`, capped by MAX_GUEST_CLIPS); the player shows the clip over the guest portrait synced to the main audio — one shared segment split keeps clip and screen timing aligned.
- "Download as one video" records in the browser (`src/lib/export-video.ts`: canvas + MediaRecorder, real time) switching anchor/guest HeyGen clips by `segmentWeights` over the voice track — HeyGen Studio cannot trim clips, and HeyGen URLs allow CORS so the canvas stays exportable.
