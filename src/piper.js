// The worker receives text, never coordinates. Only static model assets are
// requested from third parties. Cache failures are safe in private browsing.
const cdn = 'https://cdn.jsdelivr.net/npm/';
const base = cdn + '@diffusionstudio/piper-wasm@1.0.0/build/';
const runtime = cdn + 'onnxruntime-web@1.21.0/dist/';

async function asset(url) {
  let cache;
  try {
    cache = await caches.open('historyroute-narration-1');
    const hit = await cache.match(url);
    if (hit) return hit.arrayBuffer();
  } catch {}
  const response = await fetch(url, { credentials: 'omit' });
  if (!response.ok) throw new Error('Voice download unavailable');
  try {
    await cache?.put(url, response.clone());
  } catch {}
  return response.arrayBuffer();
}

export async function loadPiper(name) {
  if (!['ryan', 'lessac'].includes(name)) throw new Error('Unsupported voice');
  const model =
    'https://huggingface.co/rhasspy/piper-voices/resolve/main/en/en_US/' +
    name +
    '/medium/en_US-' +
    name +
    '-medium.onnx';
  const [ort, { createPiperPhonemize }, data, weights, configBytes] = await Promise.all([
    import(runtime + 'ort.wasm.min.mjs'),
    import(cdn + '@mintplex-labs/piper-tts-web@1.0.5/dist/piper-o91UDS6e.js'),
    asset(base + 'piper_phonemize.data'),
    asset(model),
    asset(model + '.json'),
  ]);
  const config = JSON.parse(new TextDecoder().decode(configBytes));
  ort.env.wasm.numThreads = 1;
  ort.env.wasm.wasmPaths = runtime;
  const session = await ort.InferenceSession.create(weights, { executionProviders: ['wasm'] });
  let ids;
  const phonemizer = await createPiperPhonemize({
    locateFile: (path) => base + path,
    getPreloadedPackage: () => data,
    print: (json) => {
      ids = JSON.parse(json).phoneme_ids;
    },
  });
  return async (text) => {
    ids = null;
    phonemizer.callMain([
      '-l',
      config.espeak.voice,
      '--input',
      JSON.stringify([{ text }]),
      '--espeak_data',
      '/espeak-ng-data',
    ]);
    if (!ids?.length) throw new Error('Could not pronounce phrase');
    const { noise_scale, length_scale, noise_w } = config.inference;
    const result = await session.run({
      input: new ort.Tensor('int64', BigInt64Array.from(ids, BigInt), [1, ids.length]),
      input_lengths: new ort.Tensor('int64', BigInt64Array.of(BigInt(ids.length)), [1]),
      scales: new ort.Tensor('float32', Float32Array.of(noise_scale, length_scale, noise_w), [3]),
    });
    return { audio: result.output.data.slice(), sampling_rate: config.audio.sample_rate };
  };
}
