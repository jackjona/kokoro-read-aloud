const $ = id => document.getElementById(id);
const VOICES = {
  'American English': 'af_heart af_bella af_nicole af_aoede af_kore af_sarah am_fenrir am_michael am_puck',
  'British English': 'bf_emma bf_isabella bm_fable bm_george',
  'Spanish': 'ef_dora em_alex', 'French': 'ff_siwis', 'Italian': 'if_sara im_nicola',
  'Portuguese (Brazil)': 'pf_dora pm_alex', 'Hindi': 'hf_alpha hm_omega',
  'Japanese (extra install)': 'jf_alpha jm_kumo', 'Chinese (extra install)': 'zf_xiaoxiao zm_yunxi'
};
const SAMPLES = { a: 'This is how I sound.', b: 'This is how I sound.', e: 'Así es como sueno.', f: 'Voici ma voix.',
  i: 'Questa è la mia voce.', p: 'Esta é a minha voz.', h: 'यह मेरी आवाज़ है।', j: 'これが私の声です。', z: '这是我的声音。' };
for (const [label, list] of Object.entries(VOICES)) {
  const g = Object.assign(document.createElement('optgroup'), { label });
  for (const v of list.split(' ')) {
    const name = v[3].toUpperCase() + v.slice(4);
    g.append(new Option(`${name} (${v[1] === 'f' ? 'female' : 'male'})`, v));
  }
  $('voice').append(g);
}
const current = () => ({ voice: $('voice').value, speed: +$('speed').value, volume: +$('volume').value });
let notice = '';
async function send(cmd, extra = {}) {
  let s;
  try { s = await chrome.runtime.sendMessage({ to: 'player', cmd, ...extra }); } catch {}
  $('now').textContent = notice || s?.error || s?.text || 'Highlight text, right-click, and choose Read aloud.';
  $('pos').textContent = s?.status === 'loading' ? 'Generating…' : s?.position || '';
  $('toggle').textContent = s?.status === 'paused' ? 'Resume' : 'Pause';
}
function save() {
  const settings = current();
  $('speedOut').textContent = settings.speed.toFixed(1) + '×';
  chrome.storage.local.set(settings);
  send('settings', { settings });
}
chrome.storage.local.get({ voice: 'af_heart', speed: 1, volume: 1 }).then(s => {
  for (const k in s) $(k).value = s[k];
  $('speedOut').textContent = (+s.speed).toFixed(1) + '×';
  send('state');
});
for (const id of ['voice', 'speed', 'volume']) $(id).oninput = save;
$('toggle').onclick = () => send('toggle');
$('stop').onclick = () => send('stop');
$('back').onclick = () => send('skip', { by: -1 });
$('next').onclick = () => send('skip', { by: 1 });
$('page').onclick = async () => {
  const r = await chrome.runtime.sendMessage({ to: 'background' });
  notice = r?.error || ''; send('state');
};
$('preview').onclick = async () => {
  notice = '';
  if (!(await chrome.offscreen.hasDocument()))
    await chrome.offscreen.createDocument({ url: 'offscreen.html', reasons: ['AUDIO_PLAYBACK'], justification: 'Play speech' });
  send('read', { text: SAMPLES[$('voice').value[0]], settings: current() });
};
setInterval(() => send('state'), 500);
