# Switchboard

A personal assistant with a handful of small tools behind it. You ask for one
thing. It works out which tool can answer, calls that one, and shows you
what came back.

**Live: https://hecsh.github.io/ai-architects-p10-assistant/**

This is the Lesson 10 starter for AI Architects. Lessons 1 to 4 built a
website that a robot kept updated on a schedule. Lessons 5 to 9 scored
whatever was typed in. This one is different: the deciding happens while
you watch, and it happens because you asked.

## The one idea

Open `bots.js`. Every tool has a line called `use` that says when it is the
right tool for the job:

```js
use: 'The weather, the temperature, whether it will rain, or whether
      someone needs a coat.',
```

That sentence is not a comment. It is handed to the model along with the
others, and the model reads the list and picks one. Nothing in the code
says "if the person said weather, call the weather tool."

So you change what this thing does by rewriting a sentence. Try narrowing
one of the `use` lines and watch a question stop reaching that tool.

Each tool also has a `wake` phrase and a few `examples`. Those are for
people, not for the model. The home screen shows them on the skill cards.

## Skills and wake words

Say **Hey Switchboard**, then ask. You can also tap a card.

| Skill | Wake phrase | Example | Where the answer comes from |
|---|---|---|---|
| Music | play some music | Play something by Olivia Rodrigo | iTunes Search |
| Scores | check the scores | Did Arsenal win? | ESPN |
| Weather | weather report | Do I need a coat today? | Open-Meteo |
| Time | what time is it | What time is it in Tokyo? | this device, plus Open-Meteo for the timezone |
| News | today's headlines | News about climate | RSS via rss2json |
| Pokemon | pokemon stats | Is Charizard any good? | PokéAPI |
| Quiz | quiz me | Give me a trivia question | Open Trivia DB |
| Anime | anime lookup | Tell me about Naruto | Jikan, with Kitsu as backup |
| Comics | show me a comic | Show me today's xkcd | xkcd, through a CORS proxy |
| Look it up | look this up | What is a black hole? | Wikipedia, then the model |
| Translate | translate this | Translate hello into Spanish | the model |
| Remember | remember this | Remember that I live in Fremont | this browser |
| My list | my todo list | Add milk to my list | this browser |
| Jokes | tell me a joke | Tell me a joke | icanhazdadjoke |
| Dogs | show me a dog | Show me a dog | Dog CEO |
| Food | help me cook | How do I make pasta? | TheMealDB |
| Money | convert money | What is 10 dollars in rupees? | Frankfurter |
| Next day off | next holiday | When is the next holiday? | Nager.Date |

## Giving it a brain

Without a key the page matches keywords instead of thinking, and says so on
screen. That is enough to show the shape of the thing, but keyword matching
is exactly what an agent is not, so it is worth replacing.

Two companies work, and you do not have to tell it which one you are using.

| | where to get one | cost |
|---|---|---|
| **Google AI Studio** | [aistudio.google.com/apikey](https://aistudio.google.com/apikey) | free |
| **OpenAI** | [platform.openai.com/api-keys](https://platform.openai.com/api-keys) | no free tier, the account needs credit on it |

Open **Settings**, paste the key, tap **Save key**. It works out which
company the key belongs to from its shape: Google keys start with `AIza`,
OpenAI keys start with `sk-`. The key is stored in this browser
(`localStorage`) so it is still there after you close the app. **Remove
key** deletes it.

It then checks the key for real, asks it which models it is allowed to run,
and offers them in a dropdown with the cheapest one picked first. No model
name is written into the code, because model names get retired.

If you are choosing for a class, use Google. It is free.

This page also keeps a client-side cap of **10 model requests per day**.
The header shows how many are left. Routing a question uses one request.
Translate and "look it up" can use a second one, because the model writes
the final sentence. The counter lives on the device and resets the next day.
It is a courtesy limit for a classroom, not a replacement for Google's own
free-tier limits.

### API key safety

- Each learner pastes **their own** key. Never put a key in the code, the
  repo, a screenshot, or a shared link.
- A key in `localStorage` is fine for a personal demo. Anyone who can use
  that browser can read it.
- Free-tier Gemini keys have Google's own rate limits. The 10-a-day cap on
  this page is extra, and it only counts requests from this browser.
- Do not embed a key in a GitHub Pages URL or in `bots.js`.

### Can this be built inside Google AI Studio's app builder?

Short answer: **not with a bring-your-own-key box.**

Google AI Studio Build mode injects the **builder's** Gemini key as a
server-side secret. Shared or published apps bill that key. The official
docs say the key is never meant to sit in the page, and AI Studio's builder
is widely reported to refuse generating a UI field that asks visitors to
paste an API key, because that pattern is also how phishing pages steal
keys.

That is the opposite of this lesson. Here every learner uses their own free
key, the key stays on their phone, and the site is a static page on GitHub
Pages. Keep building Switchboard as this HTML/JS app, or export any AI
Studio draft and host it yourself after adding the settings field. Do not
rely on AI Studio's hosted preview if the class needs BYOK.

## INSTALL

The live link is a normal website that can sit on a home screen. No app
store.

### Android (Chrome)

1. Open https://hecsh.github.io/ai-architects-p10-assistant/ in Chrome.
2. Tap the **install** button (the download icon) if it appears, or open
   Chrome's menu and tap **Install app** / **Add to Home screen**.
3. Open Switchboard from the home screen. It runs fullscreen.

### iPhone (Safari)

1. Open the live link in **Safari**. Chrome on iPhone cannot add PWAs the
   same way.
2. Tap the **Share** button.
3. Tap **Add to Home Screen**, then **Add**.

### Updates without reinstalling

`sw.js` now asks the internet first for the page and its files, and only
falls back to the saved copy when the phone is offline. After a new version
is published, close and reopen the installed app (or pull to refresh in the
browser). You should not need to delete the home-screen icon.

If a phone still shows an old build, open the live link in the browser
once, then reopen the installed app.

## Adding a tool

In `bots.js`, copy an existing block and change these things:

| field  | what it is                                        |
|--------|---------------------------------------------------|
| `id`   | a short name used in the code                     |
| `name` | what you see on screen                            |
| `wake` | a short phrase people can say                     |
| `examples` | 2 or 3 prompts shown on the card              |
| `use`  | **when** to use it, written for the model to read |
| `run`  | the code that does the job                        |

Set `on: false` on any tool to switch it off without deleting it.

Rules for a new tool: no account, no key, no card, and it has to allow being
read from a web page. That last one catches people out. Plenty of perfectly
good websites refuse, and the error that comes back says so.

## The files

```
index.html             the page
styles.css             the assistant look
app.js                 the part that decides, plus settings and install
bots.js                the tools. the only file most people touch
manifest.webmanifest   what it is called once installed
sw.js                  keeps a copy so it opens offline, and fetches updates
icon.svg + the pngs    the app icon
```

GitHub Pages still publishes this repo from the `main` branch, root folder.
The live URL does not change.
