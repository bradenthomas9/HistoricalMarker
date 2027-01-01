// Keep initials, honorifics, and decimals with their sentence. Prefer a
// breath at punctuation over splitting a sentence at a fixed character count.
const sentences = new Intl.Segmenter('en', { granularity: 'sentence' });
const abbreviation =
  /(?:^|\s)(?:[A-Z]|St|Mt|Ft|Dr|Rev|Mrs?|Ms|Gen|Gov|Col|Lt|Capt|Sgt|Hon|Jan|Feb|Mar|Apr|Aug|Sept?|Oct|Nov|Dec|Jr|Sr|No|[A-Z]\.[A-Z])\.\s*$/;

export function phrases(text) {
  const chunks = [];
  let pending = '';
  function flush() {
    while (pending.length > 180) {
      const section = pending.slice(0, 180);
      const pause = Math.max(
        section.lastIndexOf(', '),
        section.lastIndexOf('; '),
        section.lastIndexOf(': '),
      );
      const space = section.lastIndexOf(' ');
      const cut = pause >= 80 ? pause + 2 : space > 0 ? space + 1 : 180;
      chunks.push(pending.slice(0, cut));
      pending = pending.slice(cut);
    }
    if (pending) chunks.push(pending);
    pending = '';
  }
  for (const { segment } of sentences.segment(text)) {
    if (pending.length + segment.length > 165 && !abbreviation.test(pending)) flush();
    pending += segment;
  }
  flush();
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
    note.textContent =
      select.value === 'device' || ready
        ? ''
        : 'First listen downloads about ' + size + ' MB. Wi-Fi recommended.';
  };
  hint();
  function stop() {
    id++;
    clearTimeout(timer);
    timer = null;
    if (source) {
      source.onended = null;
      if (source.buffer) source.stop();
      source = null;
    }
    hint();
  }
  function speak(text, done, fail) {
    const ticket = ++id;
    const queue = phrases(text);
    const error = () => {
      if (ticket !== id) return;
      if (context?.state === 'closed') context = null;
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
        try {
          startBuffer();
        } catch {
          error();
        }
      }
      function startBuffer() {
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
      worker.onmessageerror = error;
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
