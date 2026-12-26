// ===========================================================================
//  THE BOT LIST
//  ---------------------------------------------------------------------------
//  This is the only file you need to touch to add, remove or turn off a bot.
//  Set `on: false` to switch one off. Learners pick which ones they want.
//
//  Every bot has:
//    id        a short name used in the code
//    name      what the learner sees
//    icon      the little picture on its card
//    wake      a short phrase that should wake this bot
//    examples  2 or 3 things a person can tap or say
//    use       WHEN to use this bot, written for the AI to read. This is the
//              most important line. The AI only has this to go on when it
//              decides which bot to wake, so it describes the job, not the bot.
//    needs     what the AI has to work out from the question, or [] for nothing
//    run       the code that actually does the job
//
//  No bot here needs an account, a key, a card or anyone's permission.
//  That is the rule. A bot a learner cannot build alone does not belong here.
// ===========================================================================

const BOTS = [

  // ---------- THE FUN ONES ----------

  {
    id: 'music', name: 'Music', icon: '🎵', on: true,
    wake: 'play some music',
    examples: ['Play something by Olivia Rodrigo', 'Find the song Blinding Lights', 'Play a Taylor Swift track'],
    use: 'Finding a song, an artist or an album, or when someone wants to hear something. Plays a short clip.',
    needs: ['search: the song or artist to look for'],
    async run({ search }, question) {
      const term = clean(search) || clean(question).replace(/^(play|find|search for|listen to)\s+/i, '');
      if (!term) return { text: 'Tell me a song or an artist and I will find a clip.' };
      const r = await getJson(`https://itunes.apple.com/search?term=${encodeURIComponent(term)}&limit=1&entity=song&media=music`);
      const t = r.results && r.results[0];
      if (!t) return { text: `Could not find anything for "${term}".` };
      return {
        text: `${t.trackName} by ${t.artistName}, from ${t.collectionName}.`,
        art: t.artworkUrl100 && t.artworkUrl100.replace('100x100', '300x300'),
        audio: t.previewUrl,
      };
    },
  },

  {
    id: 'scores', name: 'Scores', icon: '⚽', on: true,
    wake: 'check the scores',
    examples: ['Did Arsenal win?', 'NBA scores today', 'What are the NFL scores?'],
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
    id: 'pokemon', name: 'Pokemon', icon: '🧩', on: true,
    wake: 'pokemon stats',
    examples: ['Is Charizard any good?', 'What type is Pikachu?', 'Tell me about Eevee'],
    use: 'Anything about a Pokemon: its stats, its type, how strong it is, what it is good against.',
    needs: ['name: the Pokemon'],
    async run({ name }, question) {
      const poke = clean(name) || (clean(question).match(/pikachu|charizard|bulbasaur|squirtle|eevee|mewtwo|snorlax|gengar|mew/i) || [])[0];
      if (!poke) return { text: 'Name a Pokemon and I will look up its stats.' };
      try {
        const p = await getJson(`https://pokeapi.co/api/v2/pokemon/${encodeURIComponent(poke.toLowerCase())}`);
        const types = p.types.map((t) => t.type.name).join(' and ');
        const stats = p.stats.map((s) => `${s.stat.name} ${s.base_stat}`).join(', ');
        return {
          text: `${cap(p.name)} is a ${types} type.\n${stats}`,
          art: p.sprites && p.sprites.other && p.sprites.other['official-artwork'] &&
               p.sprites.other['official-artwork'].front_default,
        };
      } catch {
        return { text: `I could not find a Pokemon called "${poke}".` };
      }
    },
  },

  {
    id: 'trivia', name: 'Quiz', icon: '🧠', on: true,
    wake: 'quiz me',
    examples: ['Quiz me', 'Give me a trivia question', 'Test me'],
    use: 'When someone wants to be quizzed, tested, or asks for a quiz question.',
    needs: [],
    async run() {
      const r = await getJson('https://opentdb.com/api.php?amount=1&type=multiple');
      const q = r.results[0];
      const all = [...q.incorrect_answers, q.correct_answer].sort();
      const asked = load('quiz_asked', 0) + 1;
      save('quiz_asked', asked);
      return {
        text: `Question ${asked}\n${unescapeHtml(q.question)}\n\n` + all.map((a, i) =>
          `${'ABCD'[i]}. ${unescapeHtml(a)}`).join('\n'),
        secret: `The answer is ${unescapeHtml(q.correct_answer)}.`,
      };
    },
  },

  {
    id: 'joke', name: 'Jokes', icon: '😂', on: true,
    wake: 'tell me a joke',
    examples: ['Tell me a joke', 'Make me laugh', 'Say something funny'],
    use: 'When someone wants a joke or wants cheering up.',
    needs: [],
    async run() {
      const res = await fetch('https://icanhazdadjoke.com/', { headers: { Accept: 'text/plain' } });
      return { text: await res.text() };
    },
  },

  {
    id: 'dog', name: 'Dogs', icon: '🐕', on: true,
    wake: 'show me a dog',
    examples: ['Show me a dog', 'I want a puppy picture', 'Cute animal please'],
    use: 'When someone wants to see a dog or a cute animal picture.',
    needs: [],
    async run() {
      const r = await getJson('https://dog.ceo/api/breeds/image/random');
      return { text: 'Here you go.', art: r.message };
    },
  },

  {
    id: 'food', name: 'Food', icon: '🍜', on: true,
    wake: 'help me cook',
    examples: ['How do I make pasta?', 'Recipe for pancakes', 'What can I cook with chicken?'],
    use: 'What to cook, how to make something, or recipes using an ingredient.',
    needs: ['dish: the food or ingredient'],
    async run({ dish }, question) {
      const meal = clean(dish) || clean(question).replace(/^(how do i make|recipe for|cook)\s+/i, '');
      const r = await getJson(`https://www.themealdb.com/api/json/v1/1/search.php?s=${encodeURIComponent(meal || 'pasta')}`);
      const m = r.meals && r.meals[0];
      if (!m) return { text: `No recipe found for ${meal}.` };
      const bits = [];
      for (let i = 1; i <= 20; i++) {
        const ing = m[`strIngredient${i}`];
        if (ing && ing.trim()) bits.push(`${m[`strMeasure${i}`]} ${ing}`.trim());
      }
      return { text: `${m.strMeal}\n\n${bits.slice(0, 8).join('\n')}`, art: m.strMealThumb };
    },
  },

  {
    id: 'anime', name: 'Anime', icon: '🎌', on: true,
    wake: 'anime lookup',
    examples: ['Tell me about Naruto', 'How many episodes is Attack on Titan?', 'Look up Spirited Away'],
    use: 'Anything about an anime show or film: the plot, the rating, how many episodes it has.',
    needs: ['name: the anime to look up'],
    async run({ name }, question) {
      const title = clean(name) || clean(question).replace(/^(tell me about|look up|what is)\s+/i, '');
      if (!title) return { text: 'Name an anime and I will look it up.' };

      // Jikan is the free MyAnimeList door. It sometimes goes quiet, so Kitsu
      // is the backup. Both allow being read from a web page.
      try {
        const r = await getJson(`https://api.jikan.moe/v4/anime?q=${encodeURIComponent(title)}&limit=1`);
        const a = r.data && r.data[0];
        if (a) {
          return {
            text: `${a.title}\nScore: ${a.score ?? 'n/a'} · Episodes: ${a.episodes ?? '?'} · ${a.status || ''}\n\n${(a.synopsis || '').slice(0, 420)}`,
            art: a.images && a.images.jpg && a.images.jpg.image_url,
          };
        }
      } catch { /* try the backup */ }

      const k = await getJson(`https://kitsu.io/api/edge/anime?filter[text]=${encodeURIComponent(title)}&page[limit]=1`);
      const a = k.data && k.data[0] && k.data[0].attributes;
      if (!a) return { text: `I could not find an anime called "${title}".` };
      return {
        text: `${a.canonicalTitle}\nScore: ${a.averageRating ?? 'n/a'} · Episodes: ${a.episodeCount ?? '?'} · ${a.status || ''}\n\n${(a.synopsis || '').slice(0, 420)}`,
        art: a.posterImage && (a.posterImage.medium || a.posterImage.small),
      };
    },
  },

  {
    id: 'comics', name: 'Comics', icon: '📰', on: true,
    wake: 'show me a comic',
    examples: ['Show me today\'s xkcd', 'Today\'s comic', 'xkcd 614'],
    use: 'When someone wants today\'s comic, an xkcd comic, or a numbered xkcd.',
    needs: ['number: the comic number, or leave it out for today\'s comic'],
    async run({ number }, question) {
      const n = number || ((clean(question).match(/\b(\d{1,4})\b/) || [])[1]);
      const path = n ? `https://xkcd.com/${n}/info.0.json` : 'https://xkcd.com/info.0.json';
      // xkcd does not let a web page read its JSON. That rule is called CORS.
      // proxy.cors.dev is a public door that adds the missing permission.
      const c = await getJson(`https://proxy.cors.dev/${path}`);
      return {
        text: `xkcd #${c.num}: ${c.safe_title}\n${c.alt || ''}`,
        art: c.img,
      };
    },
  },

  // ---------- THE USEFUL ONES ----------

  {
    id: 'weather', name: 'Weather', icon: '🌦️', on: true,
    wake: 'weather report',
    examples: ['Do I need a coat today?', 'Weather in Tokyo', 'Will it rain in London?'],
    use: 'The weather, the temperature, whether it will rain, or whether someone needs a coat.',
    needs: ['place: the town or city. If the person did not say one, use what you remember about them.'],
    async run({ place }) {
      const g = await getJson(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(place || 'London')}&count=1`);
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
    id: 'time', name: 'Time', icon: '🕒', on: true,
    wake: 'what time is it',
    examples: ['What time is it?', 'What time is it in Tokyo?', 'Time in New York'],
    use: 'The current time, the date, or what time it is in a city or country.',
    needs: ['place: the city, or leave it out for the time on this device'],
    async run({ place }) {
      if (!clean(place)) {
        const now = new Date();
        return { text: `It is ${now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })} on ${now.toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' })} here.` };
      }
      const g = await getJson(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(place)}&count=1`);
      const spot = g.results && g.results[0];
      if (!spot || !spot.timezone) return { text: `I cannot find a place called "${place}".` };
      // The browser already knows how to turn a timezone name into a clock.
      // That avoids a second website, and timeapi.io refused to be read from
      // this page even though curl could see it.
      const clock = new Intl.DateTimeFormat('en-GB', {
        timeZone: spot.timezone,
        weekday: 'long', day: 'numeric', month: 'long',
        hour: 'numeric', minute: '2-digit',
      }).format(new Date());
      return { text: `In ${spot.name} it is ${clock} (${spot.timezone}).` };
    },
  },

  {
    id: 'news', name: 'News', icon: '🗞️', on: true,
    wake: 'today\'s headlines',
    examples: ['What is in the news?', 'News about climate', 'Headlines about space'],
    use: 'News, headlines, or what is happening with something in the world right now.',
    needs: ['topic: what the news should be about, or leave it out for today\'s top headlines'],
    // Most news sites refuse to be read by a web page from another site. That
    // rule is called CORS. rss2json reads a public RSS feed on our behalf and
    // hands back JSON a page is allowed to see. RSS is the same kind of feed
    // lessons 1 to 4 used, just fetched from the browser this time.
    async run({ topic }) {
      let subject = clean(topic);
      // Keyword mode sometimes hands over the whole question as the topic.
      if (!subject || /^(what is in the news|the news|news|headlines|today'?s headlines|what'?s happening)$/i.test(subject)) {
        subject = '';
      }
      const feed = subject
        ? `https://news.google.com/rss/search?q=${encodeURIComponent(subject)}&hl=en-US&gl=US&ceid=US:en`
        : 'https://feeds.bbci.co.uk/news/rss.xml';
      try {
        const r = await getJson(`https://api.rss2json.com/v1/api.json?rss_url=${encodeURIComponent(feed)}`);
        const items = (r.items || []).filter((i) => i.title).slice(0, 5);
        if (items.length) {
          return { text: (subject ? `Latest on ${subject}:\n` : 'Today\'s headlines:\n')
            + items.map((i) => '• ' + i.title).join('\n') };
        }
      } catch { /* fall through to the backup */ }

      // Backup: Hacker News, newest first. The old search without a date
      // filter returned stories from years ago, which is why news looked stale.
      const q = subject ? `&query=${encodeURIComponent(subject)}` : '';
      const r = await getJson(`https://hn.algolia.com/api/v1/search_by_date?tags=story&hitsPerPage=5${q}`);
      const hits = (r.hits || []).filter((h) => h.title);
      return {
        text: hits.length
          ? hits.map((h) => '• ' + h.title).join('\n')
          : `Nothing in the news about ${subject || 'that'} right now.`,
      };
    },
  },

  {
    id: 'lookup', name: 'Look it up', icon: '🔎', on: true,
    wake: 'look this up',
    examples: ['What is a black hole?', 'Who is Ada Lovelace?', 'Tell me about photosynthesis'],
    use: 'Explaining what something is: a fact, a place, a person, an idea. The everyday what is question.',
    needs: ['thing: what to look up'],
    // Wikipedia page names have to match exactly, so guessing the title from
    // the question often 404s. Searching first finds the real page name.
    async run({ thing }, question) {
      const query = clean(thing) || clean(question).replace(/^(what is|who is|what are|tell me about|look up)\s+/i, '');
      if (!query) return { text: 'Tell me what you want looked up.' };

      const search = await getJson(
        `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(query)}&utf8=1&format=json&origin=*`
      );
      const hit = search.query && search.query.search && search.query.search[0];
      if (!hit) return { text: `Nothing found about ${query}.` };

      const page = await getJson(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(hit.title)}`);
      if (!page.extract) return { text: `Nothing found about ${query}.` };

      return {
        text: page.extract,
        art: page.thumbnail && page.thumbnail.source,
        ask: `The person asked: "${question || query}"\n\nWikipedia says:\n${page.extract}\n\nAnswer in two to four short sentences a teenager can follow. Use only this extract. If it does not fully answer the question, say what Wikipedia does tell us.`,
      };
    },
  },

  {
    id: 'money', name: 'Money', icon: '💱', on: true,
    wake: 'convert money',
    examples: ['What is 10 dollars in rupees?', 'Convert 20 euros to pounds', 'How much is 5 pounds in dollars?'],
    use: 'Changing an amount of money from one country to another.',
    needs: ['amount: the number', 'from: the currency code it is now, like USD',
            'to: the currency code to change it to, like INR'],
    async run({ amount, from, to }) {
      const n = Number(amount) || 1;
      const a = String(from || 'USD').toUpperCase();
      const b = String(to || 'INR').toUpperCase();
      const r = await getJson(`https://api.frankfurter.dev/v1/latest?base=${a}&symbols=${b}`);
      const rate = r.rates[b];
      return { text: `${n} ${a} is about ${(n * rate).toFixed(2)} ${b}.` };
    },
  },

  {
    id: 'translate', name: 'Translate', icon: '🌐', on: true,
    wake: 'translate this',
    examples: ['Translate hello into Spanish', 'Say good morning in French', 'How do you say thank you in Hindi?'],
    use: 'Saying something in another language. Translate the person\'s words. Do not just reply in that language.',
    needs: ['phrase: the exact words to translate', 'language: the language to put it into'],
    async run({ phrase, language }, question) {
      const text = clean(phrase) || extractPhrase(question);
      const lang = clean(language) || 'Spanish';
      if (!text) return { text: 'Tell me the words to translate, and the language.' };
      // The translate tool has no website behind it. It hands the exact
      // phrase back to the model. If the phrase is missing, the model just
      // chats in the other language, which is the bug testers hit.
      return {
        ask: `Translate the TEXT below into ${lang}.\n`
           + `Reply with only the translation of that exact text. Do not add a greeting, a note, or the original language.\n\n`
           + `TEXT:\n${text}`,
      };
    },
  },

  {
    id: 'holiday', name: 'Next day off', icon: '🎉', on: true,
    wake: 'next holiday',
    examples: ['When is the next holiday?', 'Next day off in India', 'Upcoming UK holidays'],
    use: 'When the next holiday or day off school is.',
    needs: ['country: the two letter country code, like US, IN or GB'],
    async run({ country }) {
      const code = String(country || 'US').toUpperCase();
      const r = await getJson(`https://date.nager.at/api/v3/NextPublicHolidays/${code}`);
      return { text: r.slice(0, 3).map((h) => `${h.localName} on ${h.date}`).join('\n') };
    },
  },

  // ---------- THE ONES THAT ARE ABOUT YOU ----------
  // These change something instead of looking something up. That is a real
  // difference and lesson 13 is built on it: asking the weather twice is
  // harmless, adding to your list twice is not.

  {
    id: 'remember', name: 'Remember', icon: '📌', on: true, changes: true,
    wake: 'remember this',
    examples: ['Remember that I live in Fremont', 'My name is Sam', 'I like mangoes'],
    use: 'When someone tells you a fact about themselves to keep: where they live, what they like, their birthday, their pet.',
    needs: ['fact: the thing to remember, written as a short sentence'],
    async run({ fact }, question) {
      const keep = clean(fact) || clean(question).replace(/^remember (that )?/i, '');
      const m = load('memory', []);
      m.push(keep);
      save('memory', m);
      return { text: `Got it. I will remember: ${keep}` };
    },
  },

  {
    id: 'list', name: 'My list', icon: '✅', on: true, changes: true,
    wake: 'my todo list',
    examples: ['Show my list', 'Add milk to my list', 'I finished homework'],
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
const clean = (s) => String(s || '').replace(/[?.!]/g, '').trim();

function extractPhrase(question) {
  return clean(question)
    .replace(/^(please\s+)?(translate|say|how do you say)\s+/i, '')
    .replace(/\s+(in|into|to)\s+(spanish|french|hindi|german|japanese|italian|korean|chinese|arabic|portuguese)$/i, '')
    .trim();
}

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
