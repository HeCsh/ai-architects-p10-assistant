// ===========================================================================
//  THE SERVER THAT HOLDS THE KEY
//  ---------------------------------------------------------------------
//  Everything the app does, it does in a browser, and a browser is a bad
//  place to keep a secret. Anything the page knows, anyone who opens the
//  page can read. So the key stops living there and lives here instead.
//
//  This file is the whole server. It does three things:
//    1. keeps the key, where nobody can read it
//    2. passes questions on to Google and passes the answers back
//    3. says yes when the page asks whether it may talk to it
//
//  It is free to run on Cloudflare. Deploying it is in worker/README.md.
//
//  What this also fixes, which is the part worth noticing: a server is not
//  a browser, so none of the rules that stopped the app reading other
//  websites apply here. And the daily limit is now one key for everybody
//  instead of thirty learners each needing their own.
// ===========================================================================

const GOOGLE = 'https://generativelanguage.googleapis.com/v1beta';

export default {
  async fetch(request, env) {
    const from = request.headers.get('Origin') || '*';

    // ALLOW_ORIGIN is the address of your own page. Set it, and only your
    // page may use this server. Leave it out and anybody who finds the
    // address can spend your allowance, which is somebody else's bill
    // waiting to happen.
    const allowed = env.ALLOW_ORIGIN || '*';
    const cors = {
      'Access-Control-Allow-Origin': allowed === '*' ? from : allowed,
      'Access-Control-Allow-Headers': 'content-type',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Max-Age': '86400',
    };

    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });

    if (allowed !== '*' && from !== allowed) {
      return reply({ error: 'This server only answers the page it was set up for.' }, 403, cors);
    }

    const key = env.GEMINI_KEY;
    if (!key) {
      return reply({ error: 'This server has no key set. Add GEMINI_KEY as a secret.' }, 500, cors);
    }

    const path = new URL(request.url).pathname.replace(/\/+$/, '');

    // ---- which models may be used ----
    if (path.endsWith('/models')) {
      const res = await fetch(`${GOOGLE}/models`, { headers: { 'x-goog-api-key': key } });
      const data = await res.json().catch(() => null);
      if (!res.ok) return reply({ error: said(data) || `Google said ${res.status}.` }, res.status, cors);
      const models = (data.models || [])
        .filter((m) => (m.supportedGenerationMethods || []).includes('generateContent'))
        .map((m) => m.name.replace(/^models\//, ''));
      return reply({ models }, 200, cors);
    }

    // ---- a question ----
    if (request.method !== 'POST') {
      return reply({ error: 'Send a question with POST, or ask /models.' }, 405, cors);
    }

    const body = await request.json().catch(() => null);
    const prompt = body && body.prompt;
    if (typeof prompt !== 'string' || !prompt.trim()) {
      return reply({ error: 'No question was sent.' }, 400, cors);
    }
    // A long prompt is either a mistake or somebody helping themselves to
    // your allowance. Neither is worth paying for.
    if (prompt.length > 20000) {
      return reply({ error: 'That question is too long.' }, 413, cors);
    }

    const model = typeof body.model === 'string' && /^[\w.-]{1,60}$/.test(body.model)
      ? body.model
      : (env.MODEL || 'gemini-3.8-flash');

    const res = await fetch(`${GOOGLE}/models/${model}:generateContent`, {
      method: 'POST',
      headers: { 'x-goog-api-key': key, 'Content-Type': 'application/json' },
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
    });
    const data = await res.json().catch(() => null);

    if (!res.ok) return reply({ error: said(data) || `Google said ${res.status}.` }, res.status, cors);

    const out = data.candidates && data.candidates[0];
    const text = out && out.content
      ? out.content.parts.map((p) => p.text || '').join('')
      : '';
    if (!text) return reply({ error: 'The model sent back nothing. It may have refused.' }, 502, cors);

    return reply({ text }, 200, cors);
  },
};

const said = (d) => d && d.error && (d.error.message || d.error);

const reply = (obj, status, cors) => new Response(JSON.stringify(obj), {
  status,
  headers: { ...cors, 'Content-Type': 'application/json' },
});
