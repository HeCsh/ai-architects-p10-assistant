# Putting the key on a server

Ten minutes, free, no card.

At the end of this your app works with **no key anywhere in the page**. Open
the page source, read every line, and there is nothing to find.

## Why bother

Open your neighbour's app and look at the page source. Their key is in there.
That is not a mistake they made, it is what happens when a browser has to keep
a secret, and it is why this lesson exists.

Moving the key to a server fixes three other things at the same time, which is
worth noticing because that is what a good design decision looks like:

- **The page can reach websites it could not reach before.** A server is not a
  browser, so none of the rules that blocked the news tool apply to it.
- **One key, not thirty.** The daily limit stops being per learner.
- **Nothing to paste.** The app just works when it loads.

## Doing it

1. Make a free account at [cloudflare.com](https://dash.cloudflare.com/sign-up)
2. **Compute (Workers)** in the sidebar, then **Create**, then **Start from
   Hello World**. Give it a name. **Deploy**.
3. **Edit code**. Delete everything in there. Paste in the whole of
   `switchboard-worker.js` from this folder. **Deploy** again.
4. **Settings**, then **Variables and Secrets**. Add a secret:
   - Name `GEMINI_KEY`
   - Value: your key from [aistudio.google.com/apikey](https://aistudio.google.com/apikey)
   - Type **Secret**, not Text. Secret means even you cannot read it back,
     which is the point.
5. Add a second one, this time as **Text**:
   - Name `ALLOW_ORIGIN`
   - Value: the address of your page, with no slash on the end, like
     `https://yourname.github.io`
6. Copy the worker's address. It looks like
   `https://switchboard.yourname.workers.dev`.

## Telling the app

Open your app, press the settings icon, and paste the worker address into the
same box the key used to go in.

The app works out which it is from what you pasted: something starting `http`
is a server, anything else is a key. Nothing else changes, and the answers are
identical, because the same model is answering. The only difference is who is
holding the key.

Then press settings again and clear the box, or open a private window, and
check it still works. If it does, nothing in the page has a key in it.

## ALLOW_ORIGIN is not optional

Without it, anybody who finds your worker's address can spend your allowance.
With it, the worker refuses every page except yours.

Worth testing: open the worker address in a browser tab directly. It should
refuse you, because a tab is not your page.

## What this does not do

It does not stop somebody who has your page open from asking a great many
questions. A real service would count requests per person and slow them down.
If you want to go further, that is the next thing to build, and the place to
build it is right here in this file, because this is the only part of the
system somebody else cannot edit.
