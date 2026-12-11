# Switchboard

A personal assistant with fifteen small tools behind it. You ask for one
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
other fourteen, and the model reads all fifteen and picks one. Nothing in
the code says "if the person said weather, call the weather tool."

So you change what this thing does by rewriting a sentence. Try narrowing
one of the `use` lines and watch a question stop reaching that tool.

The green line that draws itself under your question is that decision. It is
the only thing on the page that moves, on purpose.

## Giving it a brain

Without a key the page matches keywords instead of thinking, and says so on
screen. That is enough to show the shape of the thing, but keyword matching
is exactly what an agent is not, so it is worth replacing.

1. Get a free key at [aistudio.google.com/apikey](https://aistudio.google.com/apikey)
2. Open the page, click **setup**, paste it in

The page checks the key with Google straight away and says what is wrong if
something is. It then asks the key which models it can run and offers them
in a dropdown. No model name is written into the code, because model names
get retired and a name baked into a file is a thing that quietly stops
working months later. That already happened here: an earlier version of this
page had `gemini-2.0-flash` in it, and that model has since been shut down.

The key is saved in your browser only and goes nowhere except to Google.
That is fine for your own demo. It is not how you would hand this to other
people, because anyone who opens the page on your computer can read it.

## Putting it on your phone

It installs like an app. No app store, nothing to pay for, nothing to sign.

- **iPhone:** open the live link in Safari, tap the share button, then
  **Add to Home Screen**
- **Android or desktop Chrome:** an **install** link appears in the header

It then opens fullscreen with its own icon and no browser around it. Three
things do that: `manifest.webmanifest` says what it is called and which icon
to use, `sw.js` keeps a copy of the page so it opens with no internet, and a
few meta tags in `index.html` tell iPhone about it.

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
bots.js                the fifteen tools. the only file most people touch
manifest.webmanifest   what it is called once installed
sw.js                  keeps a copy so it opens offline
icon.svg + the pngs    the app icon
```
