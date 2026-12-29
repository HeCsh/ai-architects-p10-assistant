# AI Architects, Lessons 10 to 15

## Project 3: a personal assistant you can install

Each lesson is 16 minutes of teaching and 40 minutes of building.

Starter repo: `HeCsh/ai-architects-p10-assistant`
Live: https://hecsh.github.io/ai-architects-p10-assistant/

By the end of Lesson 15 every learner has an app on their own phone home
screen, holding their own to do list, answering in their own words, built on
their own free key.

---

## What this project is

A to do list that you can talk to.

That framing matters and it is worth saying to learners on day one. The list
is the part that is theirs. Everything else in the app fetches something from
a website and forgets it. The list is still there tomorrow, which is what
makes people open it twice.

The assistant is how the list gets filled. You say "remind me to bring my gym
kit tomorrow" and something has to work out that this is a job, not a
question, pull out the job itself, notice the word tomorrow, and put it in the
right place. That is the whole agentic idea, hiding inside something a
twelve year old actually wants.

---

## The arc

| | Lesson | The one idea |
|---|---|---|
| 10 | Get it running | A sentence can be a program |
| 11 | Make the list yours | Changing behaviour without writing code |
| 12 | Add a tool of your own | What an agent can and cannot reach |
| 13 | Make it read what came back | Think, act, observe, answer |
| 14 | Where the key lives | Why a server exists |
| 15 | Make it yours and ship it | Shipping is a skill |

---

# Lesson 10: Get it running

**The one idea:** the tool descriptions are the program.

## Teaching (16 min)

| Min | Teacher | Learner |
|---|---|---|
| 0 | Open the live app. Add two jobs by talking to it. Tick one off. | Watches |
| 3 | Ask it the weather. Point at the line that draws across to the tool it picked. | Watches |
| 5 | Open `bots.js` on screen. Read one `use` line aloud. | Follows along |
| 8 | "This sentence is not a comment. The model reads all seventeen of these and picks one. Nothing in the code says if they said weather call the weather tool." | Questions |
| 12 | Narrow one `use` line live. Ask the same question. It goes somewhere else. | Watches it break |
| 15 | "You change what this does by rewriting a sentence." | |

## Build (40 min)

### Build sheet

| | |
|---|---|
| **Goal** | The app running on your own machine, with your own key, answering you |
| **In** | The starter repo, a Google account |
| **Out** | A live link of your own, and one job on your own list |
| **Steps** | Use this template → turn on Pages → get a key at aistudio.google.com/apikey → open your link → setup → paste → add a job |
| **Done when** | The setup panel says "key works", and your own list has something on it |

### When it goes wrong

These are all real. Every one happened while this project was being built.

- **"That does not look like a key."** Google changed its key format in May 2026
  from `AIza` to `AQ.`. The app no longer checks the shape, but plenty of other
  tools still do. Good first encounter with the idea that a format was never a
  promise.
- **The key looks right and is refused.** The AI Studio key list shows a
  shortened version. Open the key itself and press Copy key.
- **It says it cannot reach the service at all.** The request never left the
  browser. Usually the page is inside a preview panel rather than its own tab.
- **It worked and now it does not.** Check the build number at the bottom of
  setup. A browser will happily serve yesterday's copy of a page.

---

# Lesson 11: Make the list yours

**The one idea:** you can change what software does without writing code.

## Teaching (16 min)

| Min | Teacher | Learner |
|---|---|---|
| 0 | "Remember to buy milk." Which tool should get that? | Argues both ways |
| 3 | Show the two descriptions, the one for facts and the one for jobs. Read the line that settles it. | Reads |
| 6 | Delete that line. Ask again. It goes to the wrong one. | Watches it break |
| 9 | Put it back. Ask again. | Watches it work |
| 12 | "That is the whole lesson. One sentence, no code, different behaviour." | |
| 14 | Show `when`, and the line saying never invent one | |

## Build (40 min)

### Build sheet

| | |
|---|---|
| **Goal** | Your list behaving the way you want it to |
| **In** | Your running app |
| **Out** | Three `use` lines you have rewritten, and a note on what changed |
| **Steps** | Pick three tools → write down what you expect → rewrite the line → test → write down what actually happened |
| **Done when** | You have made it get something wrong on purpose, and then fixed it |

### Things worth trying

- Make the list tool refuse anything that is not about school
- Make the weather tool answer only for where you live
- Write a `use` line so bad that two tools fight over the same question

### When it goes wrong

- **It picks the right tool but fills it in wrongly.** The `needs` lines are
  the instructions for that. Add an example to the `needs` line. That one fix
  is what stopped "how do you say good morning in Spanish" being translated
  whole, question and all.
- **Two tools now overlap.** Good. That is the bug. Decide which one should
  win and say so in both descriptions.

---

# Lesson 12: Add a tool of your own

**The one idea:** an agent can only reach what it is given, and not every
website will let it in.

## Teaching (16 min)

| Min | Teacher | Learner |
|---|---|---|
| 0 | Take suggestions for a new tool. Write four on the board. | Suggests |
| 4 | Try one live. Fetch it from the page. Watch it be refused. | Watches |
| 7 | Explain CORS in one sentence: a website decides whether other sites may read it, and most say no. | |
| 10 | Show one that works. Show the same request working from a terminal. | Notices the difference |
| 13 | "The code is fine. The browser is the problem. Hold that thought until lesson 14." | |

## Build (40 min)

### Build sheet

| | |
|---|---|
| **Goal** | One new tool, working, that nobody else in the room has |
| **In** | Your app, a website with a free API |
| **Out** | A new block in `bots.js` with `id`, `name`, `use`, `needs`, `run` |
| **Steps** | Find an API → test it in the browser console first → copy an existing tool → change the four parts → write the `use` line last |
| **Done when** | You ask a question in your own words and your own tool answers |

### Rules for a new tool

No account. No key. No card. And it has to allow being read from a web page.
That last one catches everybody.

### When it goes wrong

- **403 or 429.** Not broken. The website is counting requests per internet
  connection, and a whole class on one school wifi looks to it like one person
  asking fifty times a minute. Apple does this. So does the weather service.
- **It works for you and not for your neighbour.** Same reason.
- **The model keeps ignoring your tool.** Read your `use` line out loud. If you
  cannot tell from it alone when to use the tool, neither can the model.

---

# Lesson 13: Make it read what came back

**The one idea:** think, act, observe, answer. Most people build the first two
and stop.

## Teaching (16 min)

| Min | Teacher | Learner |
|---|---|---|
| 0 | Ask for football news with the observe step switched off. Five headlines appear. | Watches |
| 2 | "What did the assistant actually do there?" | Works out: nothing |
| 5 | Draw the four steps. Point at the missing one. | Copies |
| 8 | Switch it on. Same question. A written answer. | Sees the difference |
| 11 | Open "what the tool actually sent back". Compare. | Compares |
| 14 | Read the line that says use only what is above, and explain why it is there. | |

## Build (40 min)

### Build sheet

| | |
|---|---|
| **Goal** | Your own tools answering in words, not dumping data |
| **In** | Your app with your own tool from lesson 12 |
| **Out** | `digest: true` on your tool, and a second prompt you have tuned |
| **Steps** | Add the flag → ask a question → open the raw output → compare → change the digest prompt → compare again |
| **Done when** | You can show somebody the raw output and the answer side by side and say why the answer is better |

### The experiment that matters

Delete **use ONLY what is above** from the digest prompt. Ask about something
recent. Watch the model quietly fill the gaps from memory, which is exactly
what the tool was there to avoid. Put it back.

That is grounding, and it is the whole reason tools exist.

### When it goes wrong

- **The answer costs two questions now.** It does. One to choose the tool, one
  to read the result. That is the price of the fourth step.
- **The answer is longer than the data.** Your digest prompt is asking it to
  pad. Say lead with what they asked for.

---

# Lesson 14: Where the key lives

**The one idea:** this is why servers exist.

## Teaching (16 min)

| Min | Teacher | Learner |
|---|---|---|
| 0 | "Open the page source on your neighbour's app. Find their key." | Finds it |
| 3 | Sit with that. | |
| 5 | List everything this caused: pasting keys, blocked requests, rate limits, a key per learner | Recalls lesson 12 |
| 9 | Compare with lessons 1 to 4. The key was in GitHub Actions. None of this happened. | Remembers |
| 12 | Draw it: page, then small server, then Google. The key only ever on the middle one. | Copies |
| 15 | "The browser is a bad place to keep a secret. That is all a server is for, today." | |

## Build (40 min)

### Build sheet

| | |
|---|---|
| **Goal** | Your app working with no key anywhere in the page |
| **In** | Your app, a free Cloudflare account |
| **Out** | A worker holding your key, and a page that calls it |
| **Steps** | Make the worker → put the key in as a secret → point the app at it → delete the key from the browser → check it still works |
| **Done when** | Your neighbour reads your whole page source and cannot find a key |

### What this also fixes

Worth drawing out, because it feels like magic and is not. The server is not
a browser, so nothing refuses it. The news tool that would not work in lesson
12 works here. The rate limit is now one key, not thirty.

One change, four problems gone. That is what a good design decision looks
like, and learners should get to feel it.

---

# Lesson 15: Make it yours and ship it

**The one idea:** a thing you named and gave to somebody is finished. A thing
in a folder is not.

## Teaching (16 min)

| Min | Teacher | Learner |
|---|---|---|
| 0 | Show three past learner apps, named and installed | Reacts |
| 4 | Install one on a phone in front of them. No app store, nothing to pay. | Watches |
| 7 | Show `manifest.webmanifest` and the icon. Three files. | Follows |
| 10 | "Name it. Not Assistant. Yours." | Starts thinking |
| 13 | Set the task: it has to be on one other person's phone by the end | |

## Build (40 min)

### Build sheet

| | |
|---|---|
| **Goal** | Your app, named, on your home screen and on somebody else's |
| **In** | Everything from lessons 10 to 14 |
| **Out** | A named, installed app, and one other person using it |
| **Steps** | Name it → change the title and manifest → draw the icon → install it → hand your link to one person → watch them use it without helping |
| **Done when** | Somebody who is not you has it on their phone and has added something to their own list |

### The part that teaches the most

Watch somebody else use it and say nothing. Write down every place they
hesitate. That list is your next version, and it is worth more than any
feedback a teacher can give.

---

## Notes for whoever is teaching this

**The model is almost never the problem.** It will look like it is, several
times. Every single time in building this project it turned out to be the
prompt, the descriptions, or something missing from what the model was given.
Three examples, all real:

- It wrote an answer down instead of saying it, because the prompt gave it no
  way to simply answer.
- It handed over raw headlines, because nobody asked it to read them.
- It could not follow a conversation, because it was never given one.

When a learner says the AI is stupid, that is the moment. Ask them what the
model was actually given. Nine times out of ten the answer is there.

**Free services count per internet connection.** A class on one wifi is one
very busy visitor. Expect 403 and 429. Build the lesson around it rather than
being surprised: it is a real constraint real engineers work around, and the
error messages in this app explain it in plain words on purpose.

**Keys.** Every learner brings their own, free, from AI Studio, no card. The
daily limit in the app starts at 50 and is there to make the cost of a
question visible rather than to police anybody. Nothing can be charged to a
free key: going over a limit refuses the request, it does not bill.

**The git history is a teaching resource.** Every bug above is a real commit
with a message explaining what went wrong and why. Worth showing learners that
professional work looks like this, and not like getting it right first time.
