const audio = new Audio();
let parts = [], i = 0, cache = new Map(), settings = {}, run = 0, status = 'idle', error = '';

function split(text) {
  const max = /^[jz]/.test(settings.voice) ? 120 : 300, out = [];
  let buf = '';
  for (const { segment } of new Intl.Segmenter(undefined, { granularity: 'sentence' }).segment(text.replace(/\s+/g, ' '))) {
    if (buf && buf.length + segment.length > max) { out.push(buf); buf = ''; }
    buf += segment;
    while (buf.length > max) {
      const cut = buf.lastIndexOf(' ', max) + 1 || max;
      out.push(buf.slice(0, cut)); buf = buf.slice(cut);
    }
  }
  if (buf.trim()) out.push(buf);
  return out;
}
function fetchPart(n) {
  if (!cache.has(n)) cache.set(n, fetch('http://127.0.0.1:8000/v1/audio/speech', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: 'mlx-community/Kokoro-82M-bf16', input: parts[n], voice: settings.voice,
      lang_code: settings.voice[0], response_format: 'wav' })
  }).then(r => { if (!r.ok) throw new Error('Server returned ' + r.status); return r.blob(); }));
  return cache.get(n);
}
function apply() { audio.defaultPlaybackRate = audio.playbackRate = +settings.speed; audio.volume = +settings.volume; }
async function play(n) {
  const id = ++run;
  audio.pause();
  if (n >= parts.length) { status = 'idle'; return; }
  i = Math.max(0, n); status = 'loading'; error = '';
  try {
    const blob = await fetchPart(i);
    if (id !== run) return;
    URL.revokeObjectURL(audio.src);
    audio.src = URL.createObjectURL(blob);
    apply();
    if (status !== 'paused') { await audio.play(); status = 'playing'; }
    if (i + 1 < parts.length) fetchPart(i + 1).catch(() => {});
  } catch (e) {
    if (id !== run) return;
    cache.delete(i); status = 'idle';
    error = e instanceof TypeError ? 'Can’t reach the server. Check that it’s running on port 8000.' : e.message + '. Check the server log.';
  }
}
audio.onended = () => { cache.delete(i); play(i + 1); };

chrome.runtime.onMessage.addListener((m, _, reply) => {
  if (m.to !== 'player') return;
  if (m.cmd === 'read') { settings = m.settings; parts = split(m.text); cache = new Map(); status = 'idle'; play(0); }
  if (m.cmd === 'settings') {
    if (m.settings.voice !== settings.voice) cache = new Map();
    settings = m.settings; apply();
  }
  if (m.cmd === 'toggle') {
    if (status === 'paused') { status = 'playing'; audio.play(); }
    else if (status !== 'idle') { status = 'paused'; audio.pause(); }
  }
  if (m.cmd === 'skip') { if (status === 'paused') status = 'loading'; play(i + m.by); }
  if (m.cmd === 'stop') { run++; audio.pause(); status = 'idle'; parts = []; cache = new Map(); }
  reply({ status, error, text: parts[i] || '', position: parts.length ? `${i + 1} of ${parts.length}` : '' });
});
