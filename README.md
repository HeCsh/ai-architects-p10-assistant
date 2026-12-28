# Switchboard

A personal assistant with seventeen small tools behind it. You ask for one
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
other sixteen, and the model reads all seventeen and picks one. Nothing in
the code says "if the person said weather, call the weather tool."

So you change what this thing does by rewriting a sentence. Try narrowing
one of the `use` lines and watch a question stop reaching that tool.

The green line that draws itself under your question is that decision. It is
the only thing on the page that moves, on purpose.

## Think, act, observe, answer

The loop has four steps and it is easy to build only the first two.

1. **Think.** The model reads your question and all seventeen descriptions.
2. **Act.** It picks one tool and that tool runs.
3. **Observe.** The tool's output goes back to the model with your original
   question.
4. **Answer.** It writes a reply in plain words.

This started life missing step 3, and the difference is stark. Ask for
football news and you got a list of five headlines, which is what a button
could have given you. Now you get told what happened. The headlines are still
there, folded under **what the tool actually sent back**, which is worth
opening: being able to see what the model was working from is most of how you
tell a good answer from a merely confident one.

Only tools that return raw material get this. A joke does not need explaining
and a photo of a dog is already the answer. Look for `digest: true` in
`bots.js`.

It costs a second call to the model, so a question that uses one of those
tools spends two of your daily allowance rather than one. That is the price of
the fourth step, and it is the step that makes this an agent instead of a
command router.

One line in that second prompt is doing most of the work: **use only what is
above**. Without it the model fills gaps from memory, and a tool was used in
the first place precisely because memory is out of date. An answer half from
the tool and half from last year is worse than either, because nothing on
screen tells you which half you are reading.

## Giving it a brain

Without a key the page matches keywords instead of thinking, and says so on
screen. That is enough to show the shape of the thing, but keyword matching
is exactly what an agent is not, so it is worth replacing.

Two companies work, and you do not have to tell it which one you are using.

| | where to get one | cost |
|---|---|---|
| **Google AI Studio** | [aistudio.google.com/apikey](https://aistudio.google.com/apikey) | free |
| **OpenAI** | [platform.openai.com/api-keys](https://platform.openai.com/api-keys) | no free tier, the account needs credit on it |

Open the page, click **setup**, paste the key in. It works out which company
the key belongs to and checks it.

It takes a guess from the shape of the key, because that is usually right and
saves asking. But a guess is all it is, and if the shape means nothing to it
the key gets tried against both services rather than turned away.

That last part is there for a reason worth telling learners about. The page
used to demand that a Google key start with `AIza`, which was true for years
until Google changed its own key format to `AQ.` in May 2026. Overnight, every
tool that checked the prefix began rejecting keys that were perfectly good,
and this one was among them. The shape of a key was never a promise anybody
made us. Whether a key is real is the service's question to answer.

It is the same mistake as writing a model name into the code, which this
project already got caught by once. Both are a guess about somebody else's
system, frozen into a file, waiting.

One practical trap: in AI Studio the list of keys shows a shortened version.
Open the key itself and use **Copy key**, or you will paste something that is
not the whole key and wonder why it is refused.

It then checks the key for real, asks it which models it is allowed to run,
and offers them in a dropdown with the cheapest one picked first. No model
name is written into the code, because model names get retired and a name
baked into a file is a thing that quietly stops working months later. That
already happened here: an earlier version of this page had `gemini-2.0-flash`
in it, and that model has since been shut down.

If you are choosing for a class, use Google. It is free, and an OpenAI key
spends real money on every question.

Worth looking at in `index.html`: the two companies want the question in
different shapes and hand the answer back in different shapes, but all of
that lives inside one small object called `PROVIDERS`. The part that decides
which tool to use is written once and does not know or care which company is
answering. Swapping one out is a ten line job. That is what the word
"interface" actually buys you.

The key is saved in your browser only and goes nowhere except to the company
it belongs to. That is fine for your own demo. It is not how you would hand
this to other people, because anyone who opens the page on your computer can
read it.

## Putting it on your phone

It installs like an app. No app store, nothing to pay for, nothing to sign.

- **iPhone:** open the live link in Safari, tap the share button, then
  **Add to Home Screen**
- **Android or desktop Chrome:** an **install** link appears in the header

It then opens fullscreen with its own icon and no browser around it. Three
things do that: `manifest.webmanifest` says what it is called and which icon
to use, `sw.js` keeps a copy of the page so it opens with no internet, and a
few meta tags in `index.html` tell iPhone about it.

## Things that only show up once it is on a phone

Four problems that were invisible on a laptop and obvious within a minute of
installing it on an Android phone. All four are worth a mention in the lesson,
because they are the difference between a web page and an app.

**There was no way home.** On a phone there is no address bar to clear, so an
app that cannot return to its own front page can only be closed and opened
again. There is now a **home** link in the header, and the title is a button.

**Back closed the app.** Android quits an installed app when back is pressed
and the page has nowhere to go. The page now puts one step into its history
when the first question is asked, so back returns to the front page and only a
second press leaves. That is one line, and it is the entire fix.

**The key did not survive a restart.** It was only saved after it had been
checked against the service, so any hiccup during the check, a busy service or
a phone with one bar, meant it was never saved at all. It is now saved as soon
as it looks like a key, and checked afterwards.

**Updates needed a reinstall.** The service worker asked the internet for the
page but served `bots.js` from its saved copy forever, so a change pushed to
GitHub reached the website and never reached an installed phone. It now
refreshes its saved copies in the background, so the app catches up on its own,
one open behind.

## How many questions a day

Under **setup** there is a daily limit, set to 50 to begin with. It counts in
the browser and resets each day. Only a question that actually reaches the
service is counted, so a failed one costs nothing: counting before the call and
not giving it back meant an afternoon of a key not working ate the whole day.

It is a guard, not a lock. Anyone who opens the code can see how to get round
it. The point is to make the cost of a question visible, not to police it.

## Adding a tool

In `bots.js`, copy an existing block and change four things:

| field  | what it is                                        |
|--------|---------------------------------------------------|
| `id`   | a short name used in the code                     |
| `name` | what you see on screen                            |
| `use`  | **when** to use it, written for the model to read |
| `run`  | the code that does the job                        |

Set `on: false` on any tool to switch it off without deleting it.

Rules for a new tool: no account, no key, no card, and it has to allow being
read from a web page. That last one catches people out. Plenty of perfectly
good websites refuse, and the error that comes back says so.

## The files

```
index.html             the page, and the part that decides
bots.js                the seventeen tools. the only file most people touch
manifest.webmanifest   what it is called once installed
sw.js                  keeps a copy so it opens offline
icon.svg + the pngs    the app icon
```
