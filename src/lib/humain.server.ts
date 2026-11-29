// HUMAIN Voice (Saudi Arabic TTS): the anchor's main voice; returns a 24 kHz mono WAV.
const URL_TTS = "https://api.voice.humain.com/v1/audio/speech";
/** mul_abdullah — male, Saudi dialect (ars), supports the [news] style. */
const ANCHOR_VOICE = "cabd361b-cb91-4eb6-8d35-c8660bf82e7a";

export async function humainSpeech(script: string): Promise<{ audio: string; mime: string } | null> {
  const key = process.env["HUMAIN_API_KEY"];
  if (!key) return null;
  try {
    const res = await fetch(URL_TTS, {
      method: "POST",
      headers: { "x-api-key": key, "Content-Type": "application/json" },
      body: JSON.stringify({ model: "nebula", input: `[news] ${script}`.slice(0, 1500), voice: ANCHOR_VOICE, response_format: "wav" }),
    });
    if (!res.ok) {
      console.error(`HUMAIN speech failed [${res.status}]: ${await res.text()}`);
      return null;
    }
    const buf = new Uint8Array(await res.arrayBuffer());
    let bin = "";
    for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode(...buf.subarray(i, i + 0x8000));
    return { audio: btoa(bin), mime: "audio/wav" };
  } catch (e) {
    console.error("HUMAIN speech error", e);
    return null;
  }
}
