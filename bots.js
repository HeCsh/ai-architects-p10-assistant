// ===========================================================================
//  THE BOT LIST
//  ---------------------------------------------------------------------------
//  This is the only file you need to touch to add, remove or turn off a bot.
//  Set `on: false` to switch one off. Learners pick which ones they want.
//
//  Every bot has:
//    id      a short name used in the code
//    name    what the learner sees
//    icon    the little picture on its card
//    use     WHEN to use this bot, written for the AI to read. This is the
//            most important line. The AI only has this to go on when it
//            decides which bot to wake, so it describes the job, not the bot.
//    needs   what the AI has to work out from the question, or [] for nothing
//    run     the code that actually does the job
//
//  No bot here needs an account, a key, a card or anyone's permission.
//  That is the rule. A bot a learner cannot build alone does not belong here.
// ===========================================================================

const BOTS = [

  // ---------- THE FUN ONES ----------

  {
    id: 'music', name: 'Music', icon: '\u{1F3B5}', on: true,
    use: 'Finding a song, an artist or an album, or when someone wants to hear something. Plays a short clip.',
    needs: ['search: the song or artist to look for'],
    async run({ search }) {
      const r = await getJson(`https://itunes.apple.com/search?term=${encodeURIComponent(search)}&limit=1&entity=song`);
      const t = r.results && r.results[0];
      if (!t) return { text: `Could not find anything for "${search}".` };
      return {
        text: `${t.trackName} by ${t.artistName}, from ${t.collectionName}.`,
        art: t.artworkUrl100 && t.artworkUrl100.replace('100x100', '300x300'),
        audio: t.previewUrl,
      };
    },
  },

  {
    id: 'scores', name: 'Scores', icon: '\u{26BD}', on: true,
    use: 'Football, soccer, basketball or American football results. Who won, what the score was, who is playing.',
    needs: ['league: one of epl, nba, nfl, mlb. Use epl for English football or soccer.'],
    async run({ league }) {
      const paths = {
        epl: 'soccer/eng.1', nba: 'basketball/nba',
        nfl: 'football/nfl', mlb: 'baseball/mlb',
      };
      const path = paths[(league || 'epl').toLowerCase()] || paths.epl;
      // site.web.api, not site.api. The shorter one refuses to be read by a
      // web page, which you only find out by trying it from a browser.
      const r = await getJson(`https://site.web.api.espn.com/apis/site/v2/sports/${path}/scoreboard`);
      const games = (r.events || []).slice(0, 5).map((e) => {
        const c = e.competitions[0], [a, b] = c.competitors;
        return `${a.team.displayName} ${a.score ?? '-'} v ${b.score ?? '-'} ${b.team.displayName}  (${c.status.type.description})`;
      });
      return { text: games.length ? games.join('\n') : 'No games on right now.' };
    },
  },

  {
    id: 'pokemon', name: 'Pokemon', icon: '\u{1F9E9}', on: true,
    use: 'Anything about a Pokemon: its stats, its type, how strong it is, what it is good against.',
    needs: ['name: the Pokemon'],
    async run({ name }) {
      const p = await getJson(`https://pokeapi.co/api/v2/pokemon/${encodeURIComponent(String(name).toLowerCase())}`);
      const types = p.types.map((t) => t.type.name).join(' and ');
      const stats = p.stats.map((s) => `${s.stat.name} ${s.base_stat}`).join(', ');
      return {
        text: `${cap(p.name)} is a ${types} type.\n${stats}`,
        art: p.sprites && p.sprites.other && p.sprites.other['official-artwork'] &&
             p.sprites.other['official-artwork'].front_default,
      };
    },
  },

  {
    id: 'trivia', name: 'Quiz', icon: '\u{1F9E0}', on: true,
    use: 'When someone wants to be quizzed, tested, or asks for a quiz question.',
    needs: [],
    async run() {
      const r = await getJson('https://opentdb.com/api.php?amount=1&type=multiple');
      const q = r.results[0];
      const all = [...q.incorrect_answers, q.correct_answer].sort();
      return {
        text: `${unescapeHtml(q.question)}\n\n` + all.map((a, i) =>
          `${'ABCD'[i]}. ${unescapeHtml(a)}`).join('\n'),
        secret: `The answer is ${unescapeHtml(q.correct_answer)}.`,
      };
    },
  },

  {
    id: 'joke', name: 'Jokes', icon: '\u{1F602}', on: true,
    use: 'When someone wants a joke or wants cheering up.',
    needs: [],
    async run() {
      const res = await fetch('https://icanhazdadjoke.com/', { headers: { Accept: 'text/plain' } });
      return { text: await res.text() };
    },
  },

  {
    id: 'dog', name: 'Dogs', icon: '\u{1F415}', on: true,
    use: 'When someone wants to see a dog or a cute animal picture.',
    needs: [],
    async run() {
      const r = await getJson('https://dog.ceo/api/breeds/image/random');
      return { text: 'Here you go.', art: r.message };
    },
  },

  {
    id: 'food', name: 'Food', icon: '\u{1F35C}', on: true,
    use: 'What to cook, how to make something, or recipes using an ingredient.',
    needs: ['dish: the food or ingredient'],
    async run({ dish }) {
      const r = await getJson(`https://www.themealdb.com/api/json/v1/1/search.php?s=${encodeURIComponent(dish)}`);
      const m = r.meals && r.meals[0];
      if (!m) return { text: `No recipe found for ${dish}.` };
      const bits = [];
      for (let i = 1; i <= 20; i++) {
        const ing = m[`strIngredient${i}`];
        if (ing && ing.trim()) bits.push(`${m[`strMeasure${i}`]} ${ing}`.trim());
      }
      return { text: `${m.strMeal}\n\n${bits.slice(0, 8).join('\n')}`, art: m.strMealThumb };
    },
  },

  // ---------- THE USEFUL ONES ----------

  {
    id: 'weather', name: 'Weather', icon: '\u{1F326}', on: true,
    use: 'The weather, the temperature, whether it will rain, or whether someone needs a coat.',
    needs: ['place: the town or city. If the person did not say one, use what you remember about them.'],
    async run({ place }) {
      const g = await getJson(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(place)}&count=1`);
      const spot = g.results && g.results[0];
      if (!spot) return { text: `I cannot find a place called "${place}".` };
      const w = await getJson(`https://api.open-meteo.com/v1/forecast?latitude=${spot.latitude}&longitude=${spot.longitude}&current=temperature_2m,weather_code&daily=temperature_2m_max,temperature_2m_min&forecast_days=1`);
      const sky = WEATHER_WORDS[w.current.weather_code] || 'hard to describe';
      return {
        text: `${spot.name}: ${Math.round(w.current.temperature_2m)} degrees and ${sky}. `
            + `Today goes from ${Math.round(w.daily.temperature_2m_min[0])} to ${Math.round(w.daily.temperature_2m_max[0])}.`,
      };
    },
  },

  {
    id: 'news', name: 'News', icon: '\u{1F4F0}', on: true,
    use: 'News, headlines, or what is happening with something in the world right now.',
    needs: ['topic: what the news should be about'],
    // Note for whoever builds this with learners: most news sites refuse to be
    // read by a web page from another site. That rule is called CORS, and it is
    // why the news bot here uses a search that does allow it. In lessons 1 to 4
    // the news came from the robot on the server, which is not stopped by that
    // rule. Same information, different door.
    async run({ topic }) {
      const r = await getJson(`https://hn.algolia.com/api/v1/search?query=${encodeURIComponent(topic)}&tags=story&hitsPerPage=4`);
      const hits = (r.hits || []).filter((h) => h.title);
      return {
        text: hits.length
          ? hits.map((h) => '• ' + h.title).join('\n')
          : `Nothing in the news about ${topic} right now.`,
      };
    },
  },

  {
    id: 'lookup', name: 'Look it up', icon: '\u{1F50D}', on: true,
    use: 'Explaining what something is: a fact, a place, a person, an idea. The everyday what is question.',
    needs: ['thing: what to look up'],
    // Wikipedia wants its page names tidy: no "a" or "the" at the front, a
    // capital letter at the start, and underscores instead of spaces. Give it
    // "a black hole" and it tries to send you somewhere else, and that redirect
    // is not allowed to be read by a web page, so the whole thing just fails.
    async run({ thing }) {
      const title = String(thing).trim()
        .replace(/^(a|an|the)\s+/i, '')
        .replace(/\s+/g, '_')
        .replace(/^./, (c) => c.toUpperCase());
      const r = await getJson(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title)}`);
      if (!r.extract) return { text: `Nothing found about ${thing}.` };
      return { text: r.extract, art: r.thumbnail && r.thumbnail.source };
    },
  },

  {
    id: 'money', name: 'Money', icon: '\u{1F4B1}', on: true,
    use: 'Changing an amount of money from one country to another.',
    needs: ['amount: the number', 'from: the currency code it is now, like USD',
            'to: the currency code to change it to, like INR'],
    async run({ amount, from, to }) {
      const r = await getJson(`https://api.frankfurter.dev/v1/latest?base=${from}&symbols=${to}`);
      const rate = r.rates[to];
      return { text: `${amount} ${from} is about ${(amount * rate).toFixed(2)} ${to}.` };
    },
  },

  {
    id: 'translate', name: 'Translate', icon: '\u{1F310}', on: true,
    use: 'Saying something in another language.',
    needs: ['phrase: what to translate', 'language: the language to put it into'],
    async run({ phrase, language }) {
      return { ask: `Translate this into ${language}. Reply with only the translation.\n\n${phrase}` };
    },
  },

  {
    id: 'holiday', name: 'Next day off', icon: '\u{1F389}', on: true,
    use: 'When the next holiday or day off school is.',
    needs: ['country: the two letter country code, like US, IN or GB'],
    async run({ country }) {
      const r = await getJson(`https://date.nager.at/api/v3/NextPublicHolidays/${country}`);
      return { text: r.slice(0, 3).map((h) => `${h.localName} on ${h.date}`).join('\n') };
    },
  },

  // ---------- THE ONES THAT ARE ABOUT YOU ----------
  // These change something instead of looking something up. That is a real
  // difference and lesson 13 is built on it: asking the weather twice is
  // harmless, adding to your list twice is not.

  {
    id: 'remember', name: 'Remember', icon: '\u{1F9F7}', on: true, changes: true,
    use: 'When someone tells you a fact about themselves to keep: where they live, what they like, their birthday, their pet.',
    needs: ['fact: the thing to remember, written as a short sentence'],
    async run({ fact }) {
      const m = load('memory', []);
      m.push(fact);
      save('memory', m);
      return { text: `Got it. I will remember: ${fact}` };
    },
  },

  {
    id: 'list', name: 'My list', icon: '\u{2705}', on: true, changes: true,
    use: 'Adding something to a to do list, showing the list, or ticking something off it.',
    needs: ['action: add, show or done', 'item: what to add or tick off, if there is one'],
    async run({ action, item }) {
      let list = load('list', []);
      if (action === 'add') {
        list.push(item); save('list', list);
        return { text: `Added "${item}". That is ${list.length} on your list.` };
      }
      if (action === 'done') {
        list = list.filter((x) => !x.toLowerCase().includes(String(item).toLowerCase()));
        save('list', list);
        return { text: `Ticked off "${item}". ${list.length} left.` };
      }
      return { text: list.length ? list.map((x, i) => `${i + 1}. ${x}`).join('\n') : 'Your list is empty.' };
    },
  },
];

// ---------- small helpers the bots share ----------

const WEATHER_WORDS = {
  0: 'clear', 1: 'mostly clear', 2: 'partly cloudy', 3: 'cloudy',
  45: 'foggy', 48: 'foggy', 51: 'drizzling', 53: 'drizzling', 55: 'drizzling',
  61: 'raining a bit', 63: 'raining', 65: 'pouring',
  71: 'snowing a bit', 73: 'snowing', 75: 'snowing hard',
  80: 'showery', 81: 'showery', 82: 'very showery',
  95: 'thundery', 96: 'thundery', 99: 'thundery',
};

async function getJson(url) {
  let res;
  try {
    res = await fetch(url);
  } catch {
    // Almost always one of two things: no internet, or the website refusing to
    // be read by a page from somewhere else. That second rule is called CORS
    // and it is why some perfectly good websites cannot be used here.
    throw new Error('I could not reach that website. It may be down, or it may not allow being read from a web page.');
  }
  if (res.status === 429) {
    // Worth knowing: free services count requests per internet connection, not
    // per person. A whole class on the same school wifi looks like one very
    // busy visitor, so this can appear even though nobody did anything wrong.
    throw new Error('That website has had too many requests from this network and is asking us to wait. Try again in a minute.');
  }
  if (!res.ok) throw new Error(`That website answered with an error (${res.status}).`);
  return res.json();
}

const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

function unescapeHtml(s) {
  const d = document.createElement('textarea');
  d.innerHTML = s;
  return d.value;
}

// The two bots above keep their data in the browser. In the real project this
// is a file in the learner's own repository, so the bot remembers no matter
// which computer they open it on.
const load = (k, fallback) => {
  try { return JSON.parse(localStorage.getItem('agent_' + k)) ?? fallback; }
  catch { return fallback; }
};
const save = (k, v) => {
  try { localStorage.setItem('agent_' + k, JSON.stringify(v)); } catch { /* private window */ }
};
