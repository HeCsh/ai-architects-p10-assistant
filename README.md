# Lesson 10: Your Assistant

One bubble you talk to, and a crew of small bots behind it. You ask something, the assistant works out which bot can help, wakes it up, and answers.

**This is the first project where the AI decides what to do.** Lesson 1 to 4 ran on a timer. Lesson 5 to 9 scored whatever was typed in. Here it reads your question and chooses.

Watch the bot chips at the top. The one it picks lights up.

## Try these

| Ask it | What should happen |
| --- | --- |
| Play something by Olivia Rodrigo | The Music bot lights up and a clip plays |
| Did Arsenal win? | The Scores bot, with real results |
| Is Charizard any good? | The Pokemon bot, with artwork |
| Remember I live in Mumbai | The Remember bot keeps it |
| Do I need a coat today? | The Weather bot, for Mumbai, without being told |
| Book me a flight to Paris | Nothing fits, and it says so |

Those last two are the ones worth watching. One shows memory feeding a different bot. The other shows it refusing instead of inventing something.

## The files

| File | What it is |
| --- | --- |
| `bots.js` | **The only file you need to touch.** Every bot lives here |
| `index.html` | The page, and the part that decides which bot to wake |

## Changing the bots

Open `bots.js`. Every bot looks like this:

```js
{
  id: 'weather', name: 'Weather', icon: '...', on: true,
  use: 'The weather, the temperature, whether it will rain, or whether someone needs a coat.',
  needs: ['place: the town or city'],
  async run({ place }) { ... }
}
```

- **Turn one off** by setting `on: false`.
- **Change when it gets used** by rewriting the `use` line.

That `use` line is the important one. It is the only thing the AI has to go on when it decides, so **the descriptions are the program**. Change the words and the behaviour changes without touching any code.

## Demo mode

Without an AI key the page matches words instead of thinking. It says so at the bottom, because word matching is exactly what an agent is not.

Paste a Google AI Studio key into the box at the bottom and it switches to the model actually deciding. The difference shows up on questions nobody wrote a keyword for, like "what should I wear today".

In the real project the key sits on a server and never reaches the browser.

## Three things found while building this

Worth keeping, because learners will hit all three.

**Some websites refuse to be read by a page from another site.** That rule is called CORS. ESPN's shorter address refuses, so this uses `site.web.api.espn.com` instead. Google News refuses entirely, so the news bot uses a search that allows it.

**Wikipedia is fussy about page names.** Ask for "a black hole" and it tries to redirect you, and that redirect is not allowed to be read by a page, so the whole thing fails with a confusing error. The lookup bot tidies the name first.

**Free services count requests per internet connection, not per person.** A whole class on the same school wifi looks like one very busy visitor, so the weather bot can start refusing even though nobody did anything wrong. It now explains that instead of showing an error code.

## Running it

Open `index.html`, or put these files in a repository with GitHub Pages switched on.
