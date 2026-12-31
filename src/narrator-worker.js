import { loadPiper } from './piper.js';
// Model assets are downloaded on demand. Only the selected voice name is
// used in asset requests. Synthesis happens locally in this worker.
let engine;
self.onmessage = async ({ data: { id, text, voice } }) => {
  try {
    if (voice.startsWith('piper-')) {
      engine ??= loadPiper(voice.slice(6));
      const generate = await engine;
      self.postMessage({ id, rendering: true });
      const result = await generate(text);
      self.postMessage({ id, samples: result.audio, rate: result.sampling_rate }, [result.audio.buffer]);
      return;
    }
    if (!engine) {
      const { KokoroTTS } = await import(
        'https://cdn.jsdelivr.net/npm/kokoro-js@1.2.1/dist/kokoro.web.js'
      );
      engine = await KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX', {
        dtype: 'q8',
        device: 'wasm',
        progress_callback: (p) => {
          if (p.status === 'progress' && p.file.endsWith('.onnx'))
            self.postMessage({ id, progress: Math.floor(p.progress) });
        },
      });
    }
    self.postMessage({ id, rendering: true });
    const result = await engine.generate(text, { voice, speed: 1 });
    self.postMessage({ id, samples: result.audio, rate: result.sampling_rate }, [result.audio.buffer]);
  } catch {
    self.postMessage({ id, error: true });
  }
};
