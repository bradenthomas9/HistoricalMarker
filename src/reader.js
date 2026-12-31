import { closestUnheard, opening, pickStory } from './stories.js';

export function createReader(seen, persist, save, saved, directions) {
  const $ = id => document.getElementById(id);
  const synth = window.speechSynthesis;
  const canSpeak = !!synth && !!window.SpeechSynthesisUtterance;
  let pool = [], current, texts = {}, audio, watcher, last = 0;
  const mark = marker => { seen.add(marker.id); persist([...seen]); };
  function stop() {
    if (audio) { audio = null; synth.cancel(); }
    $('listen').textContent = 'Listen';
    $('long-read').textContent = 'Listen to full text';
  }
  function endDrive(message = '') {
    if (watcher != null) navigator.geolocation.clearWatch(watcher);
    watcher = null;
    stop();
    $('drive').textContent = 'Start drive';
    $('drive-status').textContent = message;
  }
  function play(full = false, intro = '') {
    if (!canSpeak || audio) return stop();
    const marker = current;
    const chunks = (intro || marker.name + '. ' + (full ? texts[marker.id] : $('excerpt').textContent))
      .match(/[\s\S]{1,160}(?:\s|$)|\S{1,160}/g);
    function next() {
      if (!chunks.length) {
        if (!intro) mark(marker);
        stop();
        return;
      }
      const line = new SpeechSynthesisUtterance(chunks.shift());
      audio = line;
      line.lang = 'en-US';
      line.onend = () => { if (audio === line) next(); };
      line.onerror = () => {
        if (audio === line) endDrive('Audio unavailable. Check your device voice settings.');
      };
      synth.speak(line);
    }
    $(full ? 'long-read' : 'listen').textContent = 'Stop audio';
    next();
  }
  function show(marker) {
    stop();
    current = marker;
    $('deep').open = false;
    $('story-title').textContent = marker.name;
    $('place').textContent = marker.county + ' County · Atlas excerpt';
    $('excerpt').textContent = opening(texts[marker.id]);
    const lead = $('excerpt').textContent.replace(/…$/, '');
    const rest = texts[marker.id].slice(lead.length).trim();
    $('inscription').textContent = rest;
    $('inscription').hidden = !rest;
    $('deep').querySelector('summary').textContent = rest ? 'Tell me more' : 'Source & directions';
    $('long-read').hidden = !rest || !canSpeak;
    $('atlas').href = marker.sourceUrl;
    $('navigate').href = directions(marker);
    $('keep').textContent = saved.has(marker.id) ? 'Saved' : 'Save';
  }
  $('listen').onclick = () => play();
  $('long-read').onclick = () => play(true);
  $('deep').ontoggle = () => {
    if ($('deep').open && current) mark(current);
    else if ($('long-read').textContent === 'Stop audio') stop();
  };
  $('keep').onclick = () => save(current);
  $('surprise').onclick = () => show(pickStory(pool,seen,current.id));
  $('drive').disabled = !canSpeak || !navigator.geolocation;
  $('listen').hidden = $('long-read').hidden = !canSpeak;
  $('drive').onclick = () => {
    if (watcher != null) return endDrive('Drive ended.');
    stop();
    last = 0;
    $('drive').textContent = 'End drive';
    $('drive-status').textContent = 'Waiting for GPS…';
    play(false, 'Drive started. Listening for nearby markers.');
    watcher = navigator.geolocation.watchPosition(({coords}) => {
      if (watcher == null) return;
      if (coords.accuracy > 500) {
        $('drive-status').textContent = 'Waiting for a more accurate GPS fix…';
        return;
      }
      $('drive-status').textContent = 'Drive active · Listening within 1½ miles';
      if (audio || Date.now() - last < 180000) return;
      const marker = closestUnheard(pool,seen,[coords.longitude,coords.latitude]);
      if (!marker) return;
      last = Date.now();
      show(marker);
      play();
    }, () => endDrive('GPS unavailable. Check location permission or use Listen.'),
    {enableHighAccuracy:true, maximumAge:5000, timeout:30000});
  };
  window.addEventListener('pagehide', () => endDrive());
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) endDrive(watcher != null ? 'Drive ended when the app went into the background.' : '');
  });
  return {
    show,
    update(matches, data, route) {
      texts = data;
      const next = matches.filter(m => m.sourceUrl && texts[m.id]);
      const changed = next.length !== pool.length || next.some((m,i) => pool[i].id !== m.id);
      if (changed || !route && watcher != null) endDrive(watcher != null ? 'Drive ended. Start again with your new selection.' : '');
      pool = next;
      $('story').hidden = !pool.length;
      $('drive-tools').hidden = !route;
      $('surprise').hidden = pool.length < 2;
      if (!pool.length) { current = null; return; }
      if (!current || !pool.some(m => m.id === current.id)) show(pickStory(pool,seen));
      $('keep').textContent = saved.has(current.id) ? 'Saved' : 'Save';
    }
  };
}
