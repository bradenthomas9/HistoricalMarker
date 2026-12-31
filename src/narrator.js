export function phrases(text) {
  const parts = text.match(/[^.!?]+[.!?]+\s*|[^.!?]+$/g) || [text];
  const chunks = [];
  for (const part of parts) {
    for (const piece of part.match(/[\s\S]{1,180}(?:\s|$)|\S{1,180}/g) || []) {
      if (chunks.length && chunks.at(-1).length + piece.length <= 165)
        chunks[chunks.length - 1] += piece;
      else chunks.push(piece);
    }
  }
  return chunks;
}

export function narrator(select, status, device) {
  let worker,
    context,
    source,
    timer,
    id = 0,
    ready = false;
  try {
    select.value = localStorage.getItem('historyroute.voice') || 'piper-ryan';
  } catch {}
  if (!select.value) select.value = 'piper-ryan';
  const note = document.getElementById('download-note');
  const hint = () => {
    status.textContent = '';
    const size = select.value.startsWith('piper-') ? 95 : 115;
    note.textContent = select.value === 'device' || ready
      ? ''
      : 'First listen downloads about ' + size + ' MB. Wi-Fi recommended.';
  };
  hint();
  function stop() {
    id++;
    clearTimeout(timer);
    if (source) {
      source.onended = null;
      source.stop();
      source = null;
    }
    hint();
  }
  function speak(text, done, fail) {
    const ticket = ++id;
    const titleEnd = text.indexOf('. ');
    const queue =
      !select.value.startsWith('piper-') && titleEnd > 0 && titleEnd < 65
        ? [text.slice(0, titleEnd + 1), ...phrases(text.slice(titleEnd + 2))]
        : phrases(text);
    const error = () => {
      if (ticket !== id) return;
      worker?.terminate();
      worker = null;
      ready = false;
      fail();
      status.textContent = 'Voice unavailable. Try again on Wi-Fi or select Device voice.';
    };
    try {
      context ??= new AudioContext();
      context.resume().catch(error);
      worker ??= new Worker(new URL('./narrator-worker.js', import.meta.url), { type: 'module' });
      worker.onerror = error;
      let pending = null;
      function request() {
        if (!queue.length) return;
        timer = setTimeout(error, 150000);
        worker.postMessage({ id: ticket, text: queue.shift(), voice: select.value });
      }
      function play() {
        if (ticket !== id || source || !pending) return;
        const { samples, rate } = pending;
        pending = null;
        const buffer = context.createBuffer(1, samples.length, rate);
        buffer.copyToChannel(samples, 0);
        source = context.createBufferSource();
        source.buffer = buffer;
        source.connect(context.destination);
        source.onended = () => {
          if (ticket !== id) return;
          source = null;
          if (pending) play();
          else if (!timer) done();
          else status.textContent = 'Preparing next sentence…';
        };
        status.textContent = '';
        source.start();
        request();
      }
      worker.onmessage = ({ data }) => {
        if (ticket !== id || data.id !== ticket) return;
        if (data.error) return error();
        if (data.progress != null) status.textContent = 'Loading voice · ' + data.progress + '%';
        else if (data.rendering) {
          if (!source) status.textContent = 'Preparing voice…';
        } else {
          clearTimeout(timer);
          timer = null;
          ready = true;
          note.textContent = '';
          pending = data;
          play();
        }
      };
      status.textContent = ready ? 'Preparing voice…' : 'Loading voice…';
      request();
    } catch {
      error();
    }
  }
  select.onchange = () => {
    device();
    worker?.terminate();
    worker = null;
    ready = false;
    try {
      localStorage.setItem('historyroute.voice', select.value);
    } catch {}
    hint();
  };
  return { stop, speak };
}
