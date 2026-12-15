const DEFAULTS = { voice: 'af_heart', speed: 1, volume: 1 };
let creating;
async function offscreen() {
  if (await chrome.offscreen.hasDocument()) return;
  creating ??= chrome.offscreen.createDocument({ url: 'offscreen.html', reasons: ['AUDIO_PLAYBACK'], justification: 'Play speech' })
    .finally(() => (creating = null));
  await creating;
}
async function read(text) {
  if (!text?.trim()) return;
  await offscreen();
  const settings = await chrome.storage.local.get(DEFAULTS);
  await chrome.runtime.sendMessage({ to: 'player', cmd: 'read', text, settings });
}
async function readTab(tab, wholePage) {
  const [r] = await chrome.scripting.executeScript({
    target: { tabId: tab.id }, args: [wholePage],
    func: all => getSelection().toString() || (all ? (document.querySelector('article, main') || document.body).innerText : '')
  });
  await read(r.result);
}
chrome.runtime.onInstalled.addListener(() =>
  chrome.contextMenus.create({ id: 'read', title: 'Read aloud', contexts: ['selection'] }));
chrome.contextMenus.onClicked.addListener(info => read(info.selectionText));
chrome.commands.onCommand.addListener((_, tab) => readTab(tab, false));
chrome.runtime.onMessage.addListener((m, _, reply) => {
  if (m.to !== 'background') return;
  chrome.tabs.query({ active: true, currentWindow: true })
    .then(([tab]) => readTab(tab, true))
    .then(() => reply({}), () => reply({ error: 'Chrome doesn’t allow reading this page.' }));
  return true;
});
