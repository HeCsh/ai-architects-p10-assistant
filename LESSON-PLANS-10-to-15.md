# AI Architects, Lessons 10 to 15

## Project 3: Orbit, a personal assistant you can install

16 minutes teaching, 40 minutes building. Every lesson, learners write code.

The starter is called Orbit. By Lesson 15 it is called whatever they call it.

Starter repo: `HeCsh/ai-architects-p10-assistant`
Live: https://hecsh.github.io/ai-architects-p10-assistant/

By Lesson 15 each learner has an app on their own phone home screen, holding
their own to do list, listening and answering out loud, running on a model
they chose, with a key they put somewhere safe.

---

## What they are building, and why this one

A to do list you can talk to.

Say that on day one. The list is the part that is theirs: everything else in
the app fetches something from a website and forgets it, and the list is still
there tomorrow. That is what makes anybody open an app twice.

The agentic machinery hides inside it. "Remind me to bring my gym kit
tomorrow" means something has to decide this is a job and not a question, pull
out the job itself, notice the word tomorrow, and put each part in the right
place. Nothing about that is obvious, and all of it is the lesson.

## The six ideas

| | Lesson | The agentic idea | What they write |
|---|---|---|---|
| 10 | Get it running | A description is a program | Rewrite a `use` line |
| 11 | Tell it what it needs | Arguments, and where they come from | Write `needs` lines with examples |
| 12 | Build a tool | Tools are what an agent can reach | A whole new tool, `fetch` and all |
| 13 | Make it read the answer | Think, act, observe, answer | A digest prompt, and `digest: true` |
| 14 | Move the key | Why servers exist | Deploy and edit a server |
| 15 | Ship it | Finished means somebody else has it | Manifest, icon, name |

---

# Lesson 10: Get it running

**The agentic idea:** an agent is not told what to do. It is told what is
available, in words, and works the rest out.

## Teaching (16 min)

| Min | Teacher | Learner |
|---|---|---|
| 0 | Talk to the live app. Add two jobs by voice. Tick one off. | Watches |
| 3 | Ask the weather. Point at the line drawing across to the tool it picked. | Watches |
| 5 | Open `bots.js`. Read one `use` line aloud, slowly. | Follows |
| 8 | "This is not a comment. The model reads all seventeen and picks. Nothing in this code says if they said weather call the weather tool." | Questions |
| 12 | Live, change `use` on the joke tool to `Only about animals.` Ask for a joke about school. It refuses. | Watches it break |
| 15 | "You changed what the software does and you did not write any code." | |

## Build (40 min)

| | |
|---|---|
| **Goal** | The app running as yours, and one deliberate change to how it thinks |
| **In** | Starter repo, a Google account |
| **Out** | Your own live link, and a `use` line you rewrote |
| **Done when** | You can make it route the same question to two different tools, on purpose |

### The code they write

Open `bots.js`, find the weather tool, and narrow it:

```js
use: 'The weather, but only for where this person lives. If they ask about '
   + 'anywhere else, this is the wrong tool.',
```

Commit. Ask "what is the weather in Tokyo". Watch where it goes instead.

Then widen it again and ask the same question. Same code, different sentence,
different behaviour. Write down in one line what you changed and what happened.

### When it goes wrong

All of these are real, and all are in the repo's commit history.

- **"That does not look like a key."** Google changed its key format in May
  2026 from `AIza` to `AQ.`. Good first run in with the idea that a format was
  never a promise anybody made you.
- **The key is right and still refused.** The AI Studio key list shows a
  shortened version. Open the key itself and press Copy key.
- **"It cannot reach the service at all."** The request never left the
  browser. Usually the page is in a preview panel rather than its own tab.
- **It worked and now it does not.** Check the build number in settings
  against what is published. A browser will serve yesterday's copy of a page
  all day without ever saying so.

  Worth telling as a story, because it happened to this repo and it cost an
  evening. The code that fetched the page said "go to the network", and it
  looked right, but the browser quietly answered from its own cache instead.
  So changes reached the website and stopped there. Every message during that
  evening was a version of "did you refresh?", which was never going to work,
  because the page looked completely normal. It was just old.

  The fix is one word, `cache: 'reload'`. The lesson is the other half: the
  app now asks the website which build is published, compares it with the
  build it is running, and says so if they differ. **Anything that can be
  silently wrong needs a way to tell you.** That is eight lines of code and it
  is in `index.html` for them to read.

---

# Lesson 11: Tell it what it needs

**The agentic idea:** picking the tool is half the job. The other half is
filling it in, and that is where agents actually fail.

## Teaching (16 min)

| Min | Teacher | Learner |
|---|---|---|
| 0 | "How do you say good morning in Spanish?" Show the old bug: it translated the whole question. | Laughs |
| 3 | Show the `needs` line that fixed it. It is one example. | Reads |
| 6 | Delete the example. Ask again. It breaks again. | Watches |
| 9 | Put it back. | |
| 11 | Show the list tool's `when`, and the line saying never invent one. Ask why that line is there. | Works out: it would guess |
| 14 | "An agent fills in a form it has never seen. Your job is to label the boxes." | |

## Build (40 min)

| | |
|---|---|
| **Goal** | Three tools that get their arguments right every time |
| **Out** | Three `needs` lines you rewrote, with a before and after note |
| **Done when** | You have found an input that broke a tool and fixed it with words only |

### The code they write

Pick any tool and give its `needs` an example. The shape that works:

```js
needs: [
  'place: just the town or city, nothing else. For "is it cold in New York '
    + 'right now" the place is "New York".',
  'when: only if they actually said one. Never invent one.',
],
```

Then try to break your own tool. Ask it something sideways. "Is it coat
weather where my gran lives." Write down what it put in the box, then add a
line to `needs` that would have stopped it.

### Worth noticing out loud

Learners will reach for code here, an `if` or a `replace`. Let one of them do
it, then show that the sentence does the same job and keeps working on inputs
the `if` never anticipated. That contrast is the lesson.

---

# Lesson 12: Build a tool

**The agentic idea:** an agent can only do what it can reach, and most of the
internet will not let a browser reach it.

## Teaching (16 min)

| Min | Teacher | Learner |
|---|---|---|
| 0 | Take four suggestions for a new tool, write them up | Suggests |
| 4 | Try one live in the console. Watch it be refused. | Watches |
| 7 | CORS in one sentence: a website decides who may read it, and most say no. | |
| 10 | Show the same request working from a terminal. Same code, different place. | Notices |
| 13 | "The code is fine. The browser is the problem. Remember that for lesson 14." | |

## Build (40 min)

| | |
|---|---|
| **Goal** | A working tool nobody else in the room has |
| **Out** | A new block in `bots.js` |
| **Done when** | You ask in your own words and your own tool answers |

### The code they write

The whole shape, which they copy and fill in:

```js
{
  id: 'cat', name: 'Cats', icon: '\u{1F431}', on: true,
  use: 'When someone wants a picture of a cat.',
  needs: [],
  async run() {
    const r = await getJson('https://api.thecatapi.com/v1/images/search');
    return { text: 'Here you go.', art: r[0].url };
  },
},
```

Test the address in the browser console **first**, before writing any tool:

```js
await fetch('https://api.thecatapi.com/v1/images/search').then(r => r.json())
```

If that line fails, no amount of tool code will save it. That order matters
and is worth insisting on.

### Rules for a new tool

No account, no key, no card, and it has to allow being read from a web page.
The last one catches everybody.

### When it goes wrong

- **403 or 429.** Not broken. The website counts requests per internet
  connection, and a class on one school wifi looks like one person asking
  fifty times a minute. Apple does this. So does the weather service.
- **It works for you and not your neighbour.** Same reason.
- **The model ignores your tool.** Read your `use` line aloud. If you cannot
  tell from it alone when to use the tool, neither can the model.

---

# Lesson 13: Make it read the answer

**The agentic idea:** think, act, observe, answer. Almost everybody builds the
first two and stops, and what they end up with is a button.

## Teaching (16 min)

| Min | Teacher | Learner |
|---|---|---|
| 0 | Ask for football news with the fourth step off. Five headlines. | Watches |
| 2 | "What did the assistant actually do there?" | Works out: nothing |
| 5 | Draw the four steps. Circle the missing one. | Copies |
| 8 | Switch it on. Same question. An answer. | Sees it |
| 11 | Open "what the tool actually sent back". Compare the two. | Compares |
| 14 | Read the line **use ONLY what is above**, and say why. | |

## Build (40 min)

| | |
|---|---|
| **Goal** | Your tool answering in words rather than dumping data |
| **Out** | `digest: true` on your tool, and a digest prompt you tuned |
| **Done when** | You can show the raw output and the answer side by side and say why the answer is better |

### The code they write

One flag on their lesson 12 tool:

```js
id: 'cat', name: 'Cats', icon: '\u{1F431}', on: true, digest: true,
```

Then find `async function digest` in `index.html` and change what it asks for.
Try all three and compare the same question:

```js
'Answer in one sentence.'
'Answer them properly, the way you would if you had just looked it up.'
'Answer like you are explaining it to a friend who was not listening.'
```

### The experiment that matters

Delete **use ONLY what is above** from the digest prompt. Ask about something
recent. Watch the model quietly fill the gaps from what it remembers, which is
exactly what the tool was there to prevent. Put the line back.

That is grounding, and it is the entire reason tools exist.

---

# Lesson 14: Move the key

**The agentic idea:** this is why servers exist, and the lesson lands because
they have spent four weeks suffering without one.

## Teaching (16 min)

| Min | Teacher | Learner |
|---|---|---|
| 0 | "Open the page source on your neighbour's app. Find their key." | Finds it |
| 3 | Let that sit. | |
| 5 | List what this caused: pasting keys, blocked requests, rate limits, a key each | Recalls lesson 12 |
| 9 | Compare lessons 1 to 4, where the key sat in GitHub Actions and none of this happened | Remembers |
| 12 | Draw it: page, small server, Google. The key only ever on the middle one. | Copies |
| 15 | "A browser is a bad place to keep a secret. That is all a server is, today." | |

## Build (40 min)

| | |
|---|---|
| **Goal** | Your app working with no key anywhere in the page |
| **Out** | A deployed worker, and the app pointed at it |
| **Done when** | Your neighbour reads your whole page source and finds nothing |

### The code they write

Deploy `worker/orbit-worker.js` by following `worker/README.md`. Then
read it, because it is short, and add one thing to it. A cap, in the worker,
where nobody can edit it out:

```js
if (prompt.length > 2000) {
  return reply({ error: 'That question is too long.' }, 413, cors);
}
```

Then ask a very long question from the app and watch your own server refuse
you. That is the point worth making: a rule in the page is a suggestion, a
rule on the server is a rule.

Then paste the worker address into the app's settings, in the same box the key
used to go in.

### What else this fixes

Draw it out, because it feels like magic and is not. A server is not a
browser, so nothing refuses it: the tools that would not work in lesson 12
work now. And the daily limit is one key for the class instead of thirty.

One change, four problems gone. Let them feel that.

---

# Lesson 15: Ship it

**The agentic idea:** none. This one is about finishing, which is a separate
skill and the one most often skipped.

## Teaching (16 min)

| Min | Teacher | Learner |
|---|---|---|
| 0 | Show three past learner apps, named, installed, on phones | Reacts |
| 4 | Install one on a phone in front of them. No app store, nothing to pay. | Watches |
| 7 | Show `manifest.webmanifest` and `icon.svg`. Three files do all of it. | Follows |
| 10 | "Name it. Not Assistant. Yours." | Thinks |
| 13 | Set the task: on one other person's phone by the end of the lesson | |

## Build (40 min)

| | |
|---|---|
| **Goal** | Your app, named, on your home screen and somebody else's |
| **Done when** | Someone who is not you has added something to their own list in it |

### Also theirs to change

Three things in `index.html` that change the character of the thing more than
any amount of code:

- `RESTING`, the line under the bubble when it is waiting
- the digest prompt, which sets how it talks
- the three colours below, which are the bubble

Have them try the voice conversation before and after changing the digest
prompt. Tap the bubble, talk, listen to the answer. A prompt that says "sound
like a person" and one that says "answer in one sentence" produce two
noticeably different companions, and hearing it out loud makes that land in a
way reading it does not.

### The code they write

`manifest.webmanifest`:

```json
{
  "name": "Orbit",
  "short_name": "Orbit",
  "theme_color": "#EEF1F5"
}
```

`index.html`: the `<title>`, the `<h1>`, and the colours at the top:

```css
--b1:#FF8A6B; --b2:#9B6CF0; --b3:#35C7C0;
```

Those three are the bubble. Change them and it is a different app.

Then `icon.svg`, which is four lines of shapes and is theirs to redraw.

### The part that teaches most

Watch somebody else use it and say nothing. Write down every place they
hesitate. That list is your next version, and it is worth more than any
feedback a teacher can give you.

---

## Notes for whoever teaches this

**The model is almost never the problem.** It will look like it is, several
times a lesson. Every single time in building this project it turned out to be
the prompt, the descriptions, or something missing from what the model was
given. Three real examples to keep in your pocket:

- It wrote an answer down instead of saying it, because the prompt gave it no
  way to simply answer.
- It handed over raw headlines, because nobody had asked it to read them.
- It could not follow a conversation, because it had never been given one.

When a learner says the AI is stupid, that is the moment. Ask what the model
was actually given. Nine times in ten the answer is right there.

**Free services count per internet connection.** A class on one wifi is one
very busy visitor. Expect 403 and 429, and build it into the lesson rather
than being ambushed by it. The error messages in this app explain it in plain
words on purpose.

**Keys.** Every learner brings their own, free, from AI Studio, no card. The
daily limit starts at 50 and exists to make the cost of a question visible,
not to police anybody. Nothing can be charged to a free key: going over a
limit refuses the request, it does not bill. After Lesson 14 one worker can
serve the whole class.

**The commit history is a teaching resource.** Every bug listed above is a
real commit with a message explaining what went wrong and why. Worth showing
learners, because professional work looks like that and not like getting it
right first time.
