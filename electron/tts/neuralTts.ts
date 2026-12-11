import { MsEdgeTTS, OUTPUT_FORMAT } from 'msedge-tts';

export const NEURAL_VOICES = [
  { id: 'it-IT-GiuseppeNeural', label: 'Giuseppe (IT · Naturale)' },
  { id: 'it-IT-IsabellaNeural', label: 'Isabella (IT · Naturale)' },
  { id: 'it-IT-DiegoNeural', label: 'Diego (IT · Naturale)' },
  { id: 'it-IT-ElsaNeural', label: 'Elsa (IT · Naturale)' },
  { id: 'en-US-AndrewNeural', label: 'Andrew (EN · Natural)' },
  { id: 'en-US-AvaNeural', label: 'Ava (EN · Natural)' },
] as const;

export async function synthesizeNeuralSpeech(
  text: string,
  voice = 'it-IT-GiuseppeNeural'
): Promise<{ ok: boolean; audioBase64?: string; mimeType?: string; error?: string }> {
  const clean = text
    .replace(/[`*_#]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 1200);

  if (!clean) {
    return { ok: false, error: 'Empty text' };
  }

  try {
    const tts = new MsEdgeTTS();
    await tts.setMetadata(voice, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);
    const { audioStream } = tts.toStream(clean);
    const chunks: Buffer[] = [];
    for await (const chunk of audioStream) {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
    }
    const audioBuffer = Buffer.concat(chunks);
    return {
      ok: true,
      audioBase64: audioBuffer.toString('base64'),
      mimeType: 'audio/mpeg',
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : String(err),
    };
  }
}
