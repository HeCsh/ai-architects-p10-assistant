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
    use: 'Playing a song, or finding one by its name or its artist. Plays a short clip. '
       + 'Use it whenever someone says play, or asks to hear something.',
    needs: ['search: the song or artist to look for'],
    // Apple does not ask for a key here, but it does count how often one
    // internet connection asks, and when it has had enough it answers 403
    // rather than saying so. A class all on the same school wifi looks to
    // Apple like one person asking fifty times a minute, so this is the bot
    // most likely to look broken when it is working exactly as designed.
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
    id: 'scores', name: 'Scores', icon: '\u{26BD}', on: true, digest: true,
    use: 'Results and fixtures for English football, basketball, American football and '
       + 'baseball. Who won, what the score was, who plays next. It knows no other '
       + 'sport. For cricket, tennis, Formula 1 or hockey, say you cannot rather than '
       + 'guessing one of these leagues.',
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
    id: 'pokemon', name: 'Pokemon', icon: '\u{1F9E9}', on: true, digest: true,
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
    use: 'When someone wants to be quizzed or tested. The question that comes back is '
       + 'random, so this cannot quiz anyone on a subject they choose.',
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
    use: 'When someone wants a joke, or wants cheering up.',
    needs: [],
    async run() {
      const res = await fetch('https://icanhazdadjoke.com/', { headers: { Accept: 'text/plain' } });
      return { text: await res.text() };
    },
  },

  {
    id: 'dog', name: 'Dogs', icon: '\u{1F415}', on: true,
    use: 'When someone wants a picture of a dog. Only dogs. For any other animal, say so.',
    needs: [],
    async run() {
      const r = await getJson('https://dog.ceo/api/breeds/image/random');
      return { text: 'Here you go.', art: r.message };
    },
  },

  {
    id: 'food', name: 'Food', icon: '\u{1F35C}', on: true, digest: true,
    use: 'What to cook, how a dish is made, or what someone could make from an '
       + 'ingredient they have in.',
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
    id: 'time', name: 'Time', icon: '\u{23F0}', on: true,
    use: 'What the time, the day or the date is, here or anywhere in the world. Not '
       + 'for working out how long until something.',
    needs: ['place: the town or city. Leave this out for the time where the person is.'],
    // Worth pointing out in the lesson: this one barely uses the internet.
    // Every browser already carries the time zones of the world, so the only
    // thing missing is which zone a place is in, and the same lookup the
    // weather bot already uses hands that over. Reaching for a website is a
    // habit. Sometimes the answer is on the machine in front of you.
    async run({ place }) {
      if (!place || !String(place).trim()) {
        return { text: `Where you are, it is ${clock(Intl.DateTimeFormat().resolvedOptions().timeZone)}.` };
      }
      const g = await getJson(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(place)}&count=1`);
      const spot = g.results && g.results[0];
      if (!spot) return { text: `I cannot find a place called "${place}".` };
      return { text: `In ${spot.name} it is ${clock(spot.timezone)}.` };
    },
  },

  {
    id: 'weather', name: 'Weather', icon: '\u{1F326}', on: true, digest: true,
    use: 'What the weather is doing, the temperature, whether it will rain, whether to '
       + 'take a coat. Today only, not a week ahead.',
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
    id: 'news', name: 'News', icon: '\u{1F4F0}', on: true, digest: true,
    use: 'What is happening in the world now, headlines, or the latest on a subject. '
       + 'Always use this rather than answering from memory, because the news changed '
       + 'after you learned anything.',
    needs: ['topic: what the news should be about'],
    // Note for whoever builds this with learners: most news sites refuse to be
    // read by a web page from another site. That rule is called CORS, and it is
    // why this cannot simply read the BBC. GDELT watches news from all over the
    // world and does allow it. In lessons 1 to 4 the news came from the robot on
    // the server, which is not stopped by that rule. Same news, different door.
    //
    // This used to search Hacker News, which does allow it but is a forum about
    // technology, so asking for news about football got you nothing real. An
    // answer that arrives without an error is not the same as a right answer.
    async run({ topic }) {
      const q = String(topic || 'world').trim() || 'world';

      // Three sources, tried in turn. Not belt and braces: no single free news
      // source survives a whole class asking at once, and the one that is best
      // when it works is also the quickest to turn people away.
      try {
        const r = await getJson('https://api.gdeltproject.org/api/v2/doc/doc'
          + `?query=${encodeURIComponent(q)}&mode=artlist&maxrecords=20&sort=datedesc&format=json`);

        const all = (r.articles || []).filter((a) => a && a.title);
        // GDELT watches the news of the whole world, so most of what comes
        // back is not in English. You can ask it to filter, but that puts a
        // colon in the web address and some networks refuse addresses with one
        // in, so the filtering happens here where nothing can block it.
        const english = all.filter((a) => !a.language || /english/i.test(a.language));
        const picked = (english.length ? english : all).slice(0, 5);

        if (picked.length) {
          return { text: picked.map((a) =>
            `\u2022 ${a.title}\n   ${a.domain || 'somewhere'}, ${ago(a.seendate)}`).join('\n\n') };
        }
      } catch { /* GDELT turns people away quickly. Try the next one. */ }

      // Second: the BBC's own headlines.
      try {
        const items = await bbc(q);
        if (items.length) return { text: 'From BBC News.\n\n' + items.join('\n\n') };
      } catch { /* and on to the last one */ }

      // Last: Hacker News. It is a technology forum, not a newspaper, so say
      // so rather than pass its posts off as the news. A tool that tells you
      // where an answer came from is worth more than one that quietly
      // substitutes a worse source and hopes nobody notices.
      const h = await getJson(`https://hn.algolia.com/api/v1/search?query=${encodeURIComponent(q)}&tags=story&hitsPerPage=4`);
      const hits = (h.hits || []).filter((x) => x.title);
      if (!hits.length) return { text: `I cannot find any news about ${q} right now.` };
      return { text: 'I could not reach either news service, so this is from Hacker News, '
                   + 'which is a technology forum rather than a newspaper. It may have '
                   + 'nothing to do with what was asked.\n\n'
                   + hits.map((x) => '\u2022 ' + x.title).join('\n') };
    },
  },

  {
    id: 'lookup', name: 'Look it up', icon: '\u{1F50D}', on: true, digest: true,
    use: 'Explaining what or who something is: a place, a person, an animal, an event, '
       + 'an idea. Use it when a short encyclopedia entry is what is wanted. For a why '
       + 'or how question that you can explain yourself, answer instead of using this.',
    needs: ['thing: what to look up'],
    // This bot used to tidy the title by hand and ask for the page directly,
    // and it failed constantly. Ask Wikipedia for "world war 2" and it wants to
    // send you on to "World War II", and a redirect to another site is one of
    // the things a web page is not allowed to follow. So it did not come back
    // with the wrong answer. It came back with nothing, which looked like a
    // broken bot rather than a redirect nobody could see.
    //
    // The fix is to let Wikipedia do the redirecting on its own server, which
    // is what redirects=1 asks for. And if the page does not exist at all, it
    // searches instead, so a whole question still finds something.
    async run({ thing }) {
      // The quick door first. It works for anything named exactly right.
      const tidy = String(thing).trim()
        .replace(/^(a|an|the)\s+/i, '')
        .replace(/\s+/g, '_')
        .replace(/^./, (c) => c.toUpperCase());
      try {
        const r = await getJson(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(tidy)}`);
        if (r.extract) return { text: r.extract.slice(0, 700), art: r.thumbnail && r.thumbnail.source };
      } catch { /* no page by that exact name, so try the other door */ }

      // The older door. Slower, but it redirects and searches for us.
      const base = 'https://en.wikipedia.org/w/api.php?origin=*&format=json'
        + '&action=query&prop=extracts%7Cpageimages&exintro&explaintext'
        + '&piprop=thumbnail&pithumbsize=320';

      let page = onlyPage(await getJson(`${base}&redirects=1&titles=${encodeURIComponent(thing)}`));

      if (!page || page.missing !== undefined || !page.extract) {
        page = onlyPage(await getJson(`${base}&generator=search&gsrlimit=1&gsrsearch=${encodeURIComponent(thing)}`));
      }
      if (!page || !page.extract) return { text: `I could not find anything about ${thing}.` };

      const first = page.extract.split('\n').filter((l) => l.trim())[0] || page.extract;
      return { text: first.slice(0, 700), art: page.thumbnail && page.thumbnail.source };
    },
  },

  {
    id: 'money', name: 'Money', icon: '\u{1F4B1}', on: true,
    use: 'Turning an amount of money from one country into another. Only swapping '
       + 'currencies, not prices, shopping or sums.',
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
    use: 'Putting words or a sentence into another language.',
    // The phrase line is written this hard on purpose. Asked to say good
    // morning in Spanish, the model used to hand over the whole question as
    // the phrase, so the thing came back as a Spanish translation of "how do
    // you say good morning in Spanish". It was in the right language and it
    // was the wrong answer. An example in the description fixed it.
    needs: ['phrase: ONLY the words to be translated, never the whole question. '
          + 'For "how do you say good morning in Spanish" the phrase is "good morning".',
            'language: the language to put it into'],
    async run({ phrase, language }) {
      return { ask: `Translate the following into ${language}.\n`
             + 'Give the translation and nothing else. Do not explain it and do not '
             + 'repeat the original.\n\n' + phrase };
    },
  },

  {
    id: 'holiday', name: 'Next day off', icon: '\u{1F389}', on: true,
    use: 'When the next public holiday or day off is.',
    needs: ['country: the two letter country code, like US, IN or GB. If they did not '
          + 'say, use where you remember them living, and US if you know nothing.'],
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
    // "Only for statements" is doing real work here. Without it the model used
    // this tool to answer "where do I live", because writing something down is
    // the only tool that touches memory at all, so it looked like the closest
    // thing. It wrote the answer down instead of saying it.
    use: 'When someone TELLS you a fact about themselves to keep: where they live, '
       + 'what they like, their birthday, their pet. Only for statements. Never for '
       + 'a question, even a question about a fact they told you before. Not for '
       + 'things that need doing either: a job belongs on the list instead.',
    needs: ['fact: the thing to remember, written as a short sentence'],
    async run({ fact }) {
      const m = load('memory', []);
      m.push(fact);
      save('memory', m);
      return { text: `Got it. I will remember: ${fact}` };
    },
  },

  {
    id: 'recall', name: 'What it knows', icon: '\u{1F4D2}', on: true,
    use: 'When someone ASKS to be shown everything you have remembered about them. '
       + 'Only for the whole list. If they ask about one particular fact and you '
       + 'already know the answer, tell them yourself instead of using this.',
    needs: [],
    // A memory you can write to and never read is not a memory, it is a bin.
    // There was a tool here that saved facts and nothing that gave them back,
    // so "where do I live" went to the tool that writes things down, and
    // asking what it knew taught it something instead.
    async run() {
      const m = load('memory', []);
      if (!m.length) {
        return { text: 'You have not told me anything about yourself yet. '
                     + 'Try saying "remember that I live in Fremont".' };
      }
      return { text: 'Here is what you have told me:\n' + m.map((x) => '\u2022 ' + x).join('\n') };
    },
  },

  {
    id: 'list', name: 'My list', icon: '\u{1F4CB}', on: true, changes: true,
    use: 'Jobs that need doing: putting one on the list, showing the list, or ticking '
       + 'one off. Use this and not the remembering tool whenever it is something to '
       + 'do rather than something to know. "Remember to buy milk" is a job.',
    needs: [
      'action: add, show, done, undo or remove',
      'item: the job itself, in the fewest words that still make sense. For '
        + '"remind me to bring my gym kit tomorrow" the item is "bring gym kit".',
      'when: only if they actually said one. today, tomorrow, Friday, after school. '
        + 'Leave it out otherwise and never invent one.',
    ],
    async run({ action, item, when }) {
      const list = loadList();
      const find = (t) => t && list.find((x) =>
        x.text.toLowerCase().includes(String(t).toLowerCase()));

      if (action === 'add') {
        if (!item) return { text: 'What would you like me to put on the list?' };
        list.push({ id: `${Date.now()}.${Math.random()}`, text: String(item).trim(),
                    when: String(when || '').trim(), done: false });
        saveList(list);
        return { text: `Added "${item}"${when ? `, ${when}` : ''}. ${left(list)}` };
      }

      if (action === 'done' || action === 'undo') {
        const hit = find(item);
        if (!hit) return { text: `There is nothing on your list about "${item}".` };
        hit.done = action === 'done';
        saveList(list);
        return { text: `${hit.done ? 'Ticked off' : 'Put back'} "${hit.text}". ${left(list)}` };
      }

      if (action === 'remove') {
        const hit = find(item);
        if (!hit) return { text: `There is nothing on your list about "${item}".` };
        saveList(list.filter((x) => x !== hit));
        return { text: `Took "${hit.text}" off the list altogether.` };
      }

      if (!list.length) return { text: 'Your list is empty.' };
      const todo = list.filter((x) => !x.done);
      const ticked = list.filter((x) => x.done);
      return { text:
        (todo.length
          ? todo.map((x) => `\u25CB ${x.text}${x.when ? ` (${x.when})` : ''}`).join('\n')
          : 'Nothing left to do.')
        + (ticked.length ? '\n\nAlready done:\n' + ticked.map((x) => `\u2713 ${x.text}`).join('\n') : '') };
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
  // Worth knowing: free services count requests per internet connection, not
  // per person. A whole class on the same school wifi looks like one very busy
  // visitor, so both of these can appear although nobody did anything wrong.
  // Some sites say 429, which means slow down. Others, Apple among them, just
  // say 403, which usually means not allowed, so it reads like a broken bot.
  if (res.status === 429 || res.status === 403) {
    throw new Error('That website has had too many requests from this network and is turning us away. '
                  + 'Nothing is broken. Wait a minute and ask again.');
  }
  if (!res.ok) throw new Error(`That website answered with an error (${res.status}).`);
  return res.json();
}

const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

// ---------------------------------------------------------------------------
//  THE BBC, READ THE LONG WAY ROUND
//
//  The BBC publishes its headlines as a feed, and will not let a web page from
//  another site read it. That is CORS again, the same wall as everywhere else
//  in this project. allorigins is a public helper that fetches a page and
//  passes it on with permission attached.
//
//  Worth being honest about in the lesson: this is somebody else's free
//  service, it can be slow or down, and every request goes through a stranger's
//  computer. Fine for headlines that are public anyway. Never for anything
//  private, and never with a key attached. The proper fix is a server of your
//  own, which is what lesson 14 is for.
// ---------------------------------------------------------------------------
const BBC_FEEDS = {
  football: 'sport/football', soccer: 'sport/football', sport: 'sport',
  cricket: 'sport/cricket', tennis: 'sport/tennis', rugby: 'sport/rugby-union',
  formula: 'sport/formula1', f1: 'sport/formula1',
  tech: 'news/technology', technology: 'news/technology',
  science: 'news/science_and_environment', environment: 'news/science_and_environment',
  climate: 'news/science_and_environment', business: 'news/business',
  politics: 'news/politics', health: 'news/health',
  entertainment: 'news/entertainment_and_arts', film: 'news/entertainment_and_arts',
  movies: 'news/entertainment_and_arts', music: 'news/entertainment_and_arts',
  uk: 'news/uk', world: 'news/world',
};

async function bbc(topic) {
  const low = String(topic).toLowerCase();
  const words = low.split(/\s+/).filter((w) => w.length > 3);
  const key = Object.keys(BBC_FEEDS).find((k) => low.includes(k));
  const feed = BBC_FEEDS[key] || 'news/world';

  const res = await fetch('https://api.allorigins.win/raw?url='
    + encodeURIComponent(`https://feeds.bbci.co.uk/${feed}/rss.xml`));
  if (!res.ok) throw new Error('the feed helper would not answer');

  const xml = new DOMParser().parseFromString(await res.text(), 'text/xml');
  let items = Array.from(xml.querySelectorAll('item')).map((it) => ({
    title: (it.querySelector('title') || {}).textContent || '',
    when: (it.querySelector('pubDate') || {}).textContent || '',
  })).filter((x) => x.title.trim());

  // A feed was matched by name, so it is already about the right thing. If it
  // was not, this is the general feed, and only the headlines that mention
  // what was asked about are any use.
  if (!key && words.length) {
    const hits = items.filter((x) => words.some((w) => x.title.toLowerCase().includes(w)));
    if (hits.length) items = hits;
  }

  return items.slice(0, 5).map((x) =>
    `\u2022 ${x.title.trim()}` + (x.when ? `\n   ${x.when.replace(/\s*[+-]\d{4}$/, '').trim()}` : ''));
}

// ---------------------------------------------------------------------------
//  THE LIST
//  The one thing in here that is really yours. Everything else fetches
//  something from a website and forgets it. This is kept.
//
//  A job used to be stored as a plain line of text, which was fine until it
//  needed a tick box and a when. Anything saved under the old shape still
//  loads: throwing away somebody's list because the code moved on is not an
//  option, and the fix is four lines.
// ---------------------------------------------------------------------------
function loadList() {
  return load('list', []).map((x, i) => (typeof x === 'string'
    ? { id: `old.${i}`, text: x, when: '', done: false }
    : x));
}

const saveList = (l) => save('list', l);

function left(l) {
  const n = l.filter((x) => !x.done).length;
  return n === 0 ? 'Nothing left to do.' : n === 1 ? 'One thing left.' : `${n} things left.`;
}

// Wikipedia hands back its pages in an object keyed by page number, which is
// no use when you asked about one thing. This digs the one page out.
function onlyPage(r) {
  const pages = r && r.query && r.query.pages;
  return pages ? Object.values(pages)[0] : null;
}

// The time somewhere, written the way a person would say it.
function clock(zone) {
  const now = new Date();
  const at = (opts) => new Intl.DateTimeFormat('en-GB', { timeZone: zone, ...opts }).format(now);
  return `${at({ hour: 'numeric', minute: '2-digit', hour12: true })}`
       + ` on ${at({ weekday: 'long', day: 'numeric', month: 'long' })}`;
}

// GDELT stamps its articles 20261228T013000Z. Turn that into "3 hours ago".
function ago(stamp) {
  const m = String(stamp || '').match(/^(\d{4})(\d\d)(\d\d)T(\d\d)(\d\d)(\d\d)Z$/);
  if (!m) return 'just now';
  const then = Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +m[6]);
  const mins = Math.max(0, Math.round((Date.now() - then) / 60000));
  if (mins < 60) return `${mins} minutes ago`;
  if (mins < 60 * 48) return `${Math.round(mins / 60)} hours ago`;
  return `${Math.round(mins / 1440)} days ago`;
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
