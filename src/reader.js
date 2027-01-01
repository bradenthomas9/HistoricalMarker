import { spokenYears } from './spoken-years.js';
import { shortPreview, cleanReading } from './previews.js';
import { narrator, phrases } from './narrator.js';
import { KM_PER_MILE } from './geo.js';
import { closestUnheard } from './stories.js';

export function createReader(seen, persist, save, saved, directions, landscape) {
  const $ = (id) => document.getElementById(id);
  const synth = window.speechSynthesis;
  const voice = $('voice');
  const local = narrator(voice, $('voice-status'), () => endDrive());
  const canSpeak = !!window.AudioContext || !!synth;
  let pool = [],
    current,
    texts = {},
    audio,
    watcher,
    last = 0;
  let session = 0,
    wake,
    latest;
  function nearbyReading() {
    if ($('peek').open || watcher == null || !latest || audio || Date.now() - last < 180000) return;
    const marker = closestUnheard(pool, seen, latest);
    if (!marker) return;
    last = Date.now();
    show(marker);
    play();
  }
  function finished(marker, intro) {
    if (!intro) mark(marker);
    stop();
    if (intro) nearbyReading();
  }
  const mark = (marker) => {
    seen.add(marker.id);
    persist([...seen]);
  };
  function stop() {
    if (audio) {
      audio = null;
      synth?.cancel();
      local.stop();
    }
    $('voice-status').textContent = '';
    $('peek-listen').textContent = 'Listen';
    $('listen').textContent = 'Listen';
    $('long-read').textContent = 'Listen to full text';
  }
  function endDrive(message = '') {
    session++;
    latest = null;
    wake?.release().catch(() => {});
    wake = null;
    if (watcher != null) navigator.geolocation.clearWatch(watcher);
    if (watcher != null) landscape(current?.coordinates, current, null);
    watcher = null;
    stop();
    $('drive').textContent = 'Start drive';
    $('audio-summary').textContent = $('drive-tools').hidden ? 'Voice' : 'Voice & drive';
    $('drive-status').textContent = message;
  }
  function play(full = false, intro = '', preview = null) {
    if (!canSpeak || audio) return stop();
    const marker = preview || current;
    const control = $(preview ? 'peek-listen' : full ? 'long-read' : 'listen');
    const prompt = spokenYears(
      intro ||
        marker.name +
          (/[.!?]$/.test(marker.name) ? ' ' : '. ') +
          (full
            ? cleanReading(texts[marker.id])
            : preview
              ? $('peek-lead').textContent
              : $('excerpt').textContent),
    );
    if (voice.value !== 'device') {
      audio = {};
      control.textContent = 'Stop audio';
      local.speak(
        prompt,
        () => finished(marker, intro),
        () => endDrive(),
      );
      return;
    }
    function deviceError() {
      endDrive();
      $('voice-status').textContent = 'Device speech unavailable. Choose another narrator under Voice.';
    }
    if (!synth) return deviceError();
    const chunks = phrases(prompt);
    function next() {
      if (!chunks.length) {
        finished(marker, intro);
        return;
      }
      const line = new SpeechSynthesisUtterance(chunks.shift());
      audio = line;
      line.lang = 'en-US';
      line.onend = () => {
        if (audio === line) next();
      };
      line.onerror = () => {
        if (audio === line) deviceError();
      };
      try {
        synth.speak(line);
      } catch {
        deviceError();
      }
    }
    control.textContent = 'Stop audio';
    next();
  }
  function show(marker) {
    stop();
    current = marker;
    landscape(watcher == null ? marker.coordinates : null, marker);
    $('deep').open = false;
    $('story-title').textContent = marker.name;
    $('place').textContent = [
      marker.county && marker.county + ' County',
      Number.isFinite(marker.alongKm) && 'Mile ' + Math.round(marker.alongKm / KM_PER_MILE),
      marker.sample && 'Demo',
    ]
      .filter(Boolean)
      .join(' · ');
    const original = texts[marker.id];
    $('excerpt').textContent = shortPreview(marker, original);
    $('inscription').textContent = original;
    $('inscription').hidden = false;
    $('deep').querySelector('summary').textContent = marker.sample
      ? 'Full summary'
      : 'More & directions';
    $('long-read').hidden = !canSpeak;
    $('atlas').href = marker.sourceUrl;
    $('navigate').href = directions(marker);
    $('navigate-waze').href = directions(marker, 'waze');
    $('keep').textContent = saved.has(marker.id) ? 'Saved' : 'Save';
  }
  $('listen').onclick = () => play();
  $('long-read').onclick = () => play(true);
  $('deep').ontoggle = () => {
    if ($('deep').open && current) mark(current);
    else if ($('long-read').textContent === 'Stop audio') stop();
  };
  $('keep').onclick = () => save(current);
  $('drive').disabled = !canSpeak || !navigator.geolocation;
  $('listen').hidden = $('long-read').hidden = !canSpeak;
  $('drive').onclick = () => {
    if (watcher != null) return endDrive('Drive ended.');
    stop();
    last = 0;
    $('drive').textContent = 'End drive';
    $('audio-summary').textContent = 'Drive active';
    $('drive-status').textContent = 'Waiting for GPS…';
    const attempt = ++session;
    play(false, 'Drive started.');
    if (session !== attempt) return;
    navigator.wakeLock
      ?.request('screen')
      .then((lock) => {
        if (session === attempt) wake = lock;
        else lock.release().catch(() => {});
      })
      .catch(() => {});
    watcher = navigator.geolocation.watchPosition(
      ({ coords }) => {
        if (watcher == null || session !== attempt) return;
        if (coords.accuracy > 500) {
          latest = null;
          $('drive-status').textContent = 'Waiting for a more accurate GPS fix…';
          return;
        }
        landscape([coords.longitude, coords.latitude], null, [coords.longitude, coords.latitude]);
        $('drive-status').textContent = 'Drive active · Listening within 1½ miles';
        latest = [coords.longitude, coords.latitude];
        nearbyReading();
      },
      (error) => {
        if (session !== attempt) return;
        latest = null;
        if (error.code === 1) endDrive('Allow location in your browser settings or use Listen.');
        else $('drive-status').textContent = 'Waiting for a GPS signal…';
      },
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 30000 },
    );
  };
  window.addEventListener('pagehide', () => endDrive());
  document.addEventListener('visibilitychange', () => {
    if (document.hidden)
      endDrive(watcher != null ? 'Drive ended when the app went into the background.' : '');
  });
  return {
    show,
    stop,
    mark,
    canSpeak,
    preview: (marker, full) => play(full, '', marker),
    update(matches, data, route, nearby) {
      texts = data;
      const next = matches.filter((m) => m.sourceUrl && texts[m.id]);
      const changed = next.length !== pool.length || next.some((m, i) => pool[i].id !== m.id);
      if (changed || (!route && watcher != null))
        endDrive(watcher != null ? 'Drive ended. Start again with your new selection.' : '');
      pool = next;
      $('story').hidden = !pool.length;
      $('drive-tools').hidden = !route;
      $('audio-summary').textContent =
        watcher != null ? 'Drive active' : route ? 'Voice & drive' : 'Voice';
      if (!pool.length) {
        current = null;
        return;
      }
      const retained = pool.find((m) => m.id === current?.id);
      if (!retained || (nearby && changed)) show(pool[0]);
      else if (retained.alongKm !== current.alongKm) show(retained);
      $('keep').textContent = saved.has(current.id) ? 'Saved' : 'Save';
    },
  };
}
