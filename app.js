// ===========================================================================
//  THE ORCHESTRATOR
//  -------------------------------------------------------------------------
//  This is the whole idea of the project, and it is not a list of if
//  statements. It hands the model the question plus a description of every
//  tool, and the model decides which one fits, or says that none do.
//
//  The descriptions in bots.js are the program. You change what this thing
//  does by rewriting a sentence, not by writing code.
// ===========================================================================

const live = BOTS.filter(b => b.on);
const DAILY_CAP = 10;
const WAKE = /^(hey |ok |okay |hi )?switchboard[,:]?\s*/i;

const state = {
  key:      localStorage.getItem('agent_key')      || '',
  model:    localStorage.getItem('agent_model')    || '',
  provider: localStorage.getItem('agent_provider') || 'google',
};

const screens = {
  home:  document.getElementById('screen-home'),
  chat:  document.getElementById('screen-chat'),
  setup: document.getElementById('screen-setup'),
  help:  document.getElementById('screen-help'),
};
const chat   = document.getElementById('chat');
const box    = document.getElementById('box');
const go     = document.getElementById('go');
const orb    = document.getElementById('orb');
const quota  = document.getElementById('quota');

let current = 'home';

function show(name, push) {
  current = name;
  Object.keys(screens).forEach((id) => screens[id].classList.toggle('on', id === name));
  document.getElementById('home-btn').setAttribute('aria-current', name === 'home' ? 'page' : 'false');
  if (push && name !== 'home') history.pushState({ screen: name }, '');
}

function goHome() {
  if (current === 'home') return;
  if (history.state && history.state.screen) history.back();
  else show('home');
}

window.addEventListener('popstate', () => show('home'));
history.replaceState({ screen: 'home' }, '');

document.getElementById('home-btn').onclick = goHome;
document.getElementById('setup-btn').onclick = () => show('setup', true);
document.getElementById('help-btn').onclick = () => show('help', true);

function todayStamp() {
  return new Date().toISOString().slice(0, 10);
}

function usage() {
  const saved = load('usage', { date: todayStamp(), used: 0 });
  if (saved.date !== todayStamp()) return { date: todayStamp(), used: 0 };
  return saved;
}

function remaining() {
  return Math.max(0, DAILY_CAP - usage().used);
}

function paintQuota() {
  const left = remaining();
  quota.hidden = !state.key;
  quota.textContent = `${left}/${DAILY_CAP} left`;
  const note = document.getElementById('quota-note');
  note.textContent = state.key
    ? `This device can ask the model ${DAILY_CAP} times today. ${left} left. The counter resets tomorrow.`
    : `After you save a key, this page allows ${DAILY_CAP} model requests a day so a free key is not used up by accident.`;
}

function bumpUsage() {
  const u = usage();
  u.used += 1;
  save('usage', u);
  paintQuota();
}

function stripWake(text) {
  return String(text || '').replace(WAKE, '').trim();
}

async function chooseTool(question) {
  const menu = live.map(b =>
    `- ${b.id}: ${b.use}`
    + (b.wake ? `\n  wake phrase: ${b.wake}` : '')
    + (b.needs.length ? `\n  needs: ${b.needs.join('; ')}` : '')
  ).join('\n');

  const memory = load('memory', []);
  const known = memory.length
    ? `\n\nWhat you already know about this person:\n${memory.map(m => '- ' + m).join('\n')}`
    : '';

  const prompt =
`You are the part of an assistant that decides which tool to use.

The tools you can reach:
${menu}${known}

The person said: "${question}"

Pick ONE tool, or none if nothing fits.
Fill every needed argument from the question. For translate, phrase must be the exact words to translate, not the whole sentence.
Reply with JSON only, nothing else:
{"bot":"the id","args":{...},"why":"six words on why"}
or if nothing fits:
{"bot":null,"reply":"a short friendly answer saying what you cannot do and what you can"}`;

  const text = await askModel(prompt);
  const match = text.match(/\{[\s\S]*\}/);
  if (!match) throw new Error('The model did not answer in a shape I could read.');
  return JSON.parse(match[0]);
}

// ---------------------------------------------------------------------------
//  TALKING TO THE MODEL
//
//  Two companies, Google and OpenAI, and the page works with either. It tells
//  them apart by the shape of the key, so nobody has to pick from a menu:
//  a Google AI Studio key starts with AIza, an OpenAI key starts with sk-.
//
//  No model name is written into the code either. Model names get retired,
//  and a name baked into a file is a thing that quietly stops working months
//  later. The page asks the key what it is allowed to run.
// ---------------------------------------------------------------------------

const PROVIDERS = {

  google: {
    label: 'Google AI Studio',
    free: true,
    owns: (key) => key.startsWith('AIza'),
    where: 'https://aistudio.google.com/apikey',

    async models(key) {
      const d = await call(`https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(key)}`);
      return (d.models || [])
        .filter((m) => (m.supportedGenerationMethods || []).includes('generateContent'))
        .map((m) => m.name.replace(/^models\//, ''));
    },

    async ask(key, model, prompt) {
      const d = await call(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(key)}`,
        { method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }) });
      const out = d.candidates && d.candidates[0];
      if (!out || !out.content) throw new Error('The model sent back nothing. It may have refused the question.');
      return out.content.parts.map((p) => p.text || '').join('');
    },
  },

  openai: {
    label: 'OpenAI',
    free: false,
    owns: (key) => key.startsWith('sk-'),
    where: 'https://platform.openai.com/api-keys',

    async models(key) {
      const d = await call('https://api.openai.com/v1/models', { headers: { Authorization: `Bearer ${key}` } });
      return (d.data || []).map((m) => m.id);
    },

    async ask(key, model, prompt) {
      const d = await call('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ model, messages: [{ role: 'user', content: prompt }] }),
      });
      const out = d.choices && d.choices[0];
      if (!out || !out.message) throw new Error('The model sent back nothing. It may have refused the question.');
      return out.message.content || '';
    },
  },
};

function whose(key) {
  const k = (key || '').trim();
  for (const id of Object.keys(PROVIDERS)) if (PROVIDERS[id].owns(k)) return id;
  return null;
}

async function call(url, opts) {
  let res;
  try {
    res = await fetch(url, opts);
  } catch {
    throw new Error('Could not reach the AI service at all. Check the internet connection.');
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const why = data && data.error && (data.error.message || data.error);
    if (res.status === 401 || res.status === 403)
      throw new Error(`That key was refused. ${why || 'Check you copied the whole thing.'}`);
    if (res.status === 404)
      throw new Error(`There is no model by that name on this key. Pick a different one under setup.`);
    if (res.status === 429)
      throw new Error('Too many questions too fast, or the account is out of credit. Wait a minute, then check the balance.');
    if (res.status === 400)
      throw new Error(`The service would not accept that. ${why || 'Check the key under setup.'}`);
    throw new Error(`The service answered with an error (${res.status}). ${why || ''}`.trim());
  }
  return data;
}

async function askModel(prompt) {
  if (!state.key) return offlineChoose(prompt);
  if (remaining() <= 0) {
    throw new Error(`That is ${DAILY_CAP} model requests for today. Come back tomorrow, or keep using the skills that do not need the model after you pick them from a card.`);
  }
  bumpUsage();
  return PROVIDERS[state.provider].ask(state.key, state.model, prompt);
}

async function listModels(key, provider) {
  const names = await PROVIDERS[provider].models(key);
  return names.filter((n) => usable(n, provider)).sort((a, b) => rank(a) - rank(b));
}

const NOT_FOR_CHAT = /embed|aqa|tts|audio|image|dall|moderation|whisper|transcribe|realtime|live|vision|gemma|learnlm|sora|codex|guardrail|computer-use/i;

function usable(name, provider) {
  if (NOT_FOR_CHAT.test(name)) return false;
  if (provider === 'openai') return /^(gpt|o\d|chatgpt)/i.test(name);
  return true;
}

function rank(name) {
  let s = 0;
  if (/nano/.test(name))                            s += 320;
  else if (/flash-lite|-mini(?![a-z])/.test(name))  s += 300;
  else if (/flash/.test(name))                      s += 200;
  else if (/pro/.test(name))                        s += 100;
  if (/preview|exp|latest|thinking/.test(name)) s -= 60;
  if (/-\d{4}-\d{2}-\d{2}$/.test(name))         s -= 40;
  s += parseFloat((name.match(/(\d+(?:\.\d+)?)/) || [, 0])[1]) * 5;
  return -s;
}

// ---------------------------------------------------------------------------
//  DEMO MODE ONLY. This is not how the real thing works.
//  With no key there is no model, so this matches words instead. It is here
//  so the page does something on a machine with nothing set up, and it is
//  meant to feel brittle, because word matching is what an agent is not.
// ---------------------------------------------------------------------------
function offlineChoose(prompt) {
  // A skill that asked the model a follow-up question, like translate, still
  // needs an answer when there is no key. Hand the prompt back as the reply.
  if (!/The person said:/.test(prompt)) return prompt;

  const q = (prompt.match(/The person said: "([^"]*)"/) || [, ''])[1].toLowerCase();
  // Whole words only. A loose search for "eat" matches "weather", which is
  // how a weather question used to wake the food skill.
  const hit = (...words) => words.some((w) => new RegExp('\\b' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b').test(q));
  const after = (...words) => {
    let s = q;
    for (const w of words) { const i = q.indexOf(w); if (i >= 0) { s = q.slice(i + w.length); break; } }
    return s.replace(/[?.!]/g, '')
            .replace(/^\s*(with|for|about|some|me|a|an|the)\s+/i, '')
            .replace(/\s+(to|on|in)\s+(my|the)\s+(list|todo|to do).*$/i, '')
            .trim();
  };

  let pick = null;
  if (hit('play', 'song', 'music', 'listen'))
    pick = { bot:'music', args:{ search: after('play something by','play','song by','music','listen to') }, why:'sounds like music' };
  else if (hit('score','won','win','match','nba','nfl','mlb'))
    pick = { bot:'scores', args:{ league: hit('nba','basketball') ? 'nba' : hit('nfl') ? 'nfl' : hit('mlb') ? 'mlb' : 'epl' }, why:'asking about sport' };
  else if (hit('pokemon','pikachu','charizard','bulbasaur','squirtle','eevee','mewtwo','snorlax'))
    pick = { bot:'pokemon', args:{ name:(q.match(/pikachu|charizard|bulbasaur|squirtle|eevee|mewtwo|snorlax/) || ['pikachu'])[0] }, why:'a pokemon was named' };
  else if (hit('quiz','test me','trivia'))
    pick = { bot:'trivia', args:{}, why:'wants a question' };
  else if (hit('joke','funny','laugh'))
    pick = { bot:'joke', args:{}, why:'wants a joke' };
  else if (hit('dog','puppy','cute animal'))
    pick = { bot:'dog', args:{}, why:'wants a dog' };
  else if (hit('anime','naruto','episode'))
    pick = { bot:'anime', args:{ name: after('tell me about','look up','anime') }, why:'asking about anime' };
  else if (hit('xkcd','comic'))
    pick = { bot:'comics', args:{ number: (q.match(/\b(\d{1,4})\b/) || [])[1] }, why:'wants a comic' };
  else if (hit('recipe','cook','food','dinner','pasta') || /how do i make/.test(q))
    pick = { bot:'food', args:{ dish: after('how do i make','recipe for','cook','make','with') }, why:'about food' };
  else if (hit('weather','rain','cold','hot','coat','temperature')) {
    const m = q.match(/\b(?:in|at)\s+([a-z\s]+)/);
    const fromMemory = (load('memory', []).join(' ').match(/lives? in ([a-z\s]+)/i) || [])[1];
    pick = { bot:'weather', args:{ place:(m && m[1].trim()) || fromMemory || 'London' }, why:'asking about weather' };
  }
  else if (hit('what time','time in','the time','clock')) {
    const m = q.match(/\b(?:in|at)\s+([a-z\s]+)/);
    pick = { bot:'time', args:{ place:(m && m[1].trim()) || '' }, why:'asking the time' };
  }
  else if (hit('news','headline','happening')) {
    const topic = after('news about','news on','headlines about');
    pick = { bot:'news', args:{ topic: /news|headline|happening/.test(topic) ? '' : topic }, why:'wants news' };
  }
  else if (hit('remember','my name is','i live','i like'))
    pick = { bot:'remember', args:{ fact: q.replace(/^remember (that )?/, '') }, why:'a fact to keep' };
  else if (hit('list','todo','to do','task'))
    pick = { bot:'list', args:{ action: hit('add') ? 'add' : hit('done','finished','tick') ? 'done' : 'show',
                                item: after('add','done','finished') }, why:'about the list' };
  else if (hit('translate','in spanish','in french','in hindi','say '))
    pick = { bot:'translate', args:{ phrase: extractPhrase(q),
             language:(q.match(/spanish|french|hindi|german|japanese|italian|korean|chinese/) || ['spanish'])[0] }, why:'wants a translation' };
  else if (hit('dollar','dollars','rupee','rupees','euro','euros','pound','pounds','convert') || /worth in/.test(q)) {
    const n = (q.match(/(\d+(?:\.\d+)?)/) || [, '10'])[1];
    pick = { bot:'money', args:{ amount:+n, from: /dollar/.test(q) ? 'USD' : /euro/.test(q) ? 'EUR' : 'GBP',
             to: /rupee/.test(q) ? 'INR' : /euro/.test(q) ? 'EUR' : 'USD' }, why:'money conversion' };
  }
  else if (hit('holiday','day off','break'))
    pick = { bot:'holiday', args:{ country: hit('india') ? 'IN' : hit('uk','britain') ? 'GB' : 'US' }, why:'asking about holidays' };
  else if (hit('what is','who is','what are','tell me about','look up'))
    pick = { bot:'lookup', args:{ thing: after('what is','who is','what are','tell me about','look up') }, why:'a what is question' };

  return JSON.stringify(pick || { bot:null,
    reply:'I have no tool for that. Try weather, time, music, news, Pokemon, or ask me to remember something.' });
}

// ===========================================================================
//  RUNNING ONE QUESTION
// ===========================================================================

function bubble(kind, text) {
  const d = document.createElement('div');
  d.className = 'bubble ' + kind;
  if (text != null) d.textContent = text;
  chat.appendChild(d);
  screens.chat.scrollTop = screens.chat.scrollHeight;
  return d;
}

async function handle(raw) {
  let question = stripWake(raw);
  if (!question || go.disabled) return;

  if (current !== 'chat') show('chat', true);
  box.value = '';
  go.disabled = true;
  orb.classList.add('thinking');

  bubble('user', raw.trim());
  const wait = bubble('bot', 'Working out which skill to wake…');

  try {
    const choice = await chooseTool(question);

    if (!choice || !choice.bot) {
      wait.textContent = (choice && choice.reply) || 'I cannot help with that one.';
      return;
    }

    const bot = live.find(b => b.id === choice.bot);
    if (!bot) {
      wait.classList.add('err');
      wait.textContent = `It picked a tool called "${choice.bot}", which does not exist.`;
      return;
    }

    wait.innerHTML = '';
    const who = document.createElement('span');
    who.className = 'who';
    who.textContent = `${bot.icon} ${bot.name}` + (choice.why ? ` · ${choice.why}` : '');
    wait.appendChild(who);

    const result = await bot.run(choice.args || {}, question);

    if (result.ask) {
      let answer;
      if (state.key) answer = await askModel(result.ask);
      else if (result.text) answer = result.text;
      else answer = 'Paste a Gemini key in Settings and I will translate that for you.';
      wait.appendChild(document.createTextNode(answer));
    } else {
      wait.appendChild(document.createTextNode(result.text || ''));
    }

    if (result.art) {
      const i = document.createElement('img');
      i.src = result.art; i.alt = ''; i.loading = 'lazy';
      i.onerror = () => i.remove();
      wait.appendChild(i);
    }
    if (result.audio) {
      const a = document.createElement('audio');
      a.controls = true; a.src = result.audio;
      wait.appendChild(a);
    }
    if (result.secret) {
      setTimeout(() => {
        const late = document.createElement('div');
        late.className = 'late';
        late.textContent = result.secret;
        wait.appendChild(late);
        screens.chat.scrollTop = screens.chat.scrollHeight;
      }, 3500);
    }
  } catch (err) {
    wait.classList.add('err');
    wait.textContent = err.message;
  } finally {
    go.disabled = false;
    orb.classList.remove('thinking');
    screens.chat.scrollTop = screens.chat.scrollHeight;
  }
}

go.onclick = () => handle(box.value);
box.onkeydown = e => { if (e.key === 'Enter') handle(box.value); };

// ---------- home cards and help ----------

const grid = document.getElementById('skill-grid');
const helpList = document.getElementById('help-list');
live.forEach((b) => {
  const card = document.createElement('button');
  card.type = 'button';
  card.className = 'skill';
  card.innerHTML = `<span class="icon">${b.icon}</span><strong>${b.name}</strong>`
    + `<span class="wake-line">Wake: ${b.wake}</span>`
    + `<span class="ex">${b.examples[0]}</span>`;
  card.onclick = () => handle(b.examples[0]);
  grid.appendChild(card);

  const block = document.createElement('div');
  block.className = 'help-skill';
  block.innerHTML = `<h3>${b.icon} ${b.name}</h3>`
    + `<p>Wake: “${b.wake}”<br>${b.examples.map((q) => '• ' + q).join('<br>')}</p>`;
  helpList.appendChild(block);
});

// ---------- saying it out loud ----------

const mic = document.getElementById('mic');
const Speech = window.SpeechRecognition || window.webkitSpeechRecognition;
if (Speech) {
  const rec = new Speech();
  rec.lang = 'en-US';
  rec.interimResults = false;
  let on = false;
  const stop = () => { on = false; mic.classList.remove('on'); orb.classList.remove('listening'); };
  mic.onclick = () => {
    if (on) { rec.stop(); stop(); }
    else { on = true; mic.classList.add('on'); orb.classList.add('listening'); try { rec.start(); } catch { stop(); } }
  };
  rec.onresult = e => { stop(); handle(e.results[0][0].transcript); };
  rec.onerror = stop;
  rec.onend = stop;
} else {
  mic.hidden = true;
}

// ===========================================================================
//  SETUP
//  The key is saved on this device as soon as it checks out, so closing the
//  app does not forget it. Remove key wipes it.
// ===========================================================================

const keyInput  = document.getElementById('key');
const modelSel  = document.getElementById('model');
const modelLab  = document.getElementById('model-label');
const setupNote = document.getElementById('setup-note');

function brainText() {
  return state.key
    ? `Every question goes to ${state.model} at ${PROVIDERS[state.provider].label}, which reads `
    + 'the tool list and decides which one to use.'
    : 'With no key there is no model, so right now it is matching keywords. Paste a key to watch it decide.';
}

function paintBrain() {
  document.getElementById('setup-what').textContent = brainText();
  document.getElementById('status-line').textContent = state.key
    ? `${PROVIDERS[state.provider].label} · ${remaining()} requests left today`
    : 'Keyword mode · paste a key in Settings';
  modelSel.hidden = !state.key;
  modelLab.hidden = !state.key;
  paintQuota();
}

function fillModels(models) {
  modelSel.innerHTML = models.map(m =>
    `<option value="${m}"${m === state.model ? ' selected' : ''}>${m}</option>`).join('');
}

async function useKey(raw) {
  const key = (raw || '').trim();
  if (!key) return;

  const provider = whose(key);
  if (!provider) {
    setupNote.className = 'note bad';
    setupNote.textContent = 'That does not look like either kind of key. A Google AI Studio '
      + 'key starts with AIza and an OpenAI key starts with sk-.';
    return;
  }

  setupNote.className = 'note';
  setupNote.textContent = `${PROVIDERS[provider].label}. Checking that key...`;

  try {
    const models = await listModels(key, provider);
    if (!models.length) throw new Error('The key works, but there are no models on it this page can talk to.');
    state.key = key;
    state.provider = provider;
    if (!models.includes(state.model)) state.model = models[0];
    localStorage.setItem('agent_key', state.key);
    localStorage.setItem('agent_model', state.model);
    localStorage.setItem('agent_provider', state.provider);
    fillModels(models);
    setupNote.className = 'note good';
    setupNote.textContent = `Saved on this device. ${models.length} models on it, using ${state.model}.`;
    keyInput.value = '';
    paintBrain();
  } catch (e) {
    setupNote.className = 'note bad';
    setupNote.textContent = `That key did not work. ${e.message}`;
  }
}

document.getElementById('save-key').onclick = () => useKey(keyInput.value);
keyInput.onkeydown = e => { if (e.key === 'Enter') useKey(keyInput.value); };

document.getElementById('remove-key').onclick = () => {
  state.key = '';
  state.model = '';
  localStorage.removeItem('agent_key');
  localStorage.removeItem('agent_model');
  localStorage.removeItem('agent_provider');
  keyInput.value = '';
  setupNote.className = 'note good';
  setupNote.textContent = 'Key removed from this device.';
  paintBrain();
};

modelSel.onchange = () => {
  state.model = modelSel.value;
  localStorage.setItem('agent_model', state.model);
  paintBrain();
};

paintBrain();
if (state.key) {
  keyInput.placeholder = 'A key is saved on this device';
  listModels(state.key, state.provider).then(fillModels).catch(() => {
    setupNote.className = 'note bad';
    setupNote.textContent = 'The saved key no longer works. Paste a new one.';
  });
}

// ===========================================================================
//  INSTALLING IT
// ===========================================================================

if ('serviceWorker' in navigator) {
  window.addEventListener('load', async () => {
    try {
      const reg = await navigator.serviceWorker.register('sw.js');
      reg.update();
      // When a new worker takes over, reload once so the phone shows the
      // new files. Without this, an installed app can keep the old copy.
      let refreshing = false;
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (refreshing) return;
        refreshing = true;
        location.reload();
      });
    } catch { /* file opened without a server */ }
  });
}

const installBtn = document.getElementById('install-btn');
let installPrompt = null;

window.addEventListener('beforeinstallprompt', e => {
  e.preventDefault();
  installPrompt = e;
  installBtn.hidden = false;
});

installBtn.onclick = () => {
  if (installPrompt) { installPrompt.prompt(); installPrompt = null; installBtn.hidden = true; }
};

const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
const installed = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone;
if (isIOS && !installed) {
  installBtn.hidden = false;
  installBtn.onclick = () => {
    show('setup', true);
    document.getElementById('install-help').textContent =
      'On iPhone: tap the share button in Safari, then Add to Home Screen.';
  };
}

show('home');
