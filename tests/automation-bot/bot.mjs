// Community Assistant + Crypto Price Alerter Bot
// ------------------------------------------------
// Transport-agnostic core: the bot consumes plain message/tick objects and
// returns plain "action" objects. A thin adapter (Telegram, Discord, ...)
// only has to translate platform events into these shapes and execute the
// returned actions. That keeps the logic testable with zero network access.
//
// Pure Node.js stdlib — no dependencies.
//
// Actions the bot can return:
//   { type: 'send',    text }                  -> post a message to the chat
//   { type: 'delete',  messageId, reason }     -> delete a message
//   { type: 'warn',    user, reason }          -> warn a user
//   { type: 'mute',    user, minutes, reason } -> mute a user
//   { type: 'alert',   text }                  -> price alert broadcast

const LINK_RE = /(https?:\/\/|www\.)\S+/i;

export class CommunityBot {
  /**
   * @param {object} opts
   * @param {number} opts.alertThresholdPct  price move % that fires an alert (default 2)
   * @param {number} opts.newMemberWindowMin minutes a member counts as "new" (default 60)
   */
  constructor(opts = {}) {
    this.alertThresholdPct = opts.alertThresholdPct ?? 2;
    this.newMemberWindowMin = opts.newMemberWindowMin ?? 60;

    this.joinedAt = new Map();   // user -> join timestamp (ms)
    this.strikes = new Map();    // user -> spam strike count
    this.reminders = [];         // { at, user, text }
    this.lastPrice = null;       // last BTC tick { price, at }
    this.alertRefPrice = null;   // price at last alert (or first tick)
  }

  /** Register a member join so "new member" moderation can apply. */
  memberJoined(user, at) {
    this.joinedAt.set(user, at);
  }

  isNewMember(user, at) {
    const joined = this.joinedAt.get(user);
    if (joined === undefined) return true; // unknown join time: treat as new
    return at - joined < this.newMemberWindowMin * 60_000;
  }

  /**
   * Handle one chat message.
   * @param {{id:number, user:string, text:string, at:number}} msg
   * @returns {object[]} actions
   */
  handleMessage(msg) {
    const actions = [];
    const text = (msg.text ?? '').trim();

    // --- Auto-moderation: links from new members -------------------------
    if (LINK_RE.test(text) && this.isNewMember(msg.user, msg.at)) {
      const strikes = (this.strikes.get(msg.user) ?? 0) + 1;
      this.strikes.set(msg.user, strikes);
      actions.push({ type: 'delete', messageId: msg.id, reason: 'link from new member' });
      if (strikes >= 2) {
        actions.push({ type: 'mute', user: msg.user, minutes: 10, reason: 'repeated spam links' });
        actions.push({ type: 'send', text: `🔇 @${msg.user} muted for 10 minutes (repeated spam links).` });
      } else {
        actions.push({ type: 'warn', user: msg.user, reason: 'links are not allowed for new members yet' });
        actions.push({ type: 'send', text: `⚠️ @${msg.user}, links are disabled for new members. Stick around a bit first! (strike ${strikes}/2)` });
      }
      return actions; // moderated messages never reach command handling
    }

    // --- Commands ---------------------------------------------------------
    if (text.startsWith('!price')) {
      const symbol = (text.split(/\s+/)[1] ?? 'BTC').toUpperCase();
      if (symbol !== 'BTC') {
        actions.push({ type: 'send', text: `Sorry, this demo feed only tracks BTC (you asked for ${symbol}).` });
      } else if (this.lastPrice === null) {
        actions.push({ type: 'send', text: 'No BTC price received yet — feed is warming up.' });
      } else {
        const p = this.lastPrice.price;
        actions.push({ type: 'send', text: `💰 BTC is $${p.toLocaleString('en-US', { maximumFractionDigits: 2 })} (as of ${new Date(this.lastPrice.at).toISOString()}).` });
      }
      return actions;
    }

    if (text.startsWith('!calc')) {
      const expr = text.slice('!calc'.length).trim();
      try {
        const value = evaluateExpression(expr);
        actions.push({ type: 'send', text: `🧮 ${expr} = ${formatNumber(value)}` });
      } catch {
        actions.push({ type: 'send', text: `Couldn't calculate "${expr}". Try something like: !calc 12 * (3 + 4) / 2` });
      }
      return actions;
    }

    if (text.startsWith('!remind')) {
      // !remind <minutes> <text>
      const m = text.match(/^!remind\s+(\d+(?:\.\d+)?)\s+(.+)$/);
      if (!m) {
        actions.push({ type: 'send', text: 'Usage: !remind <minutes> <what> — e.g. !remind 5 check the oven' });
        return actions;
      }
      const minutes = Number(m[1]);
      const what = m[2];
      this.reminders.push({ at: msg.at + minutes * 60_000, user: msg.user, text: what });
      actions.push({ type: 'send', text: `⏰ Got it, @${msg.user} — I'll remind you in ${minutes} min: "${what}".` });
      return actions;
    }

    if (text === '!help') {
      actions.push({ type: 'send', text: 'Commands: !price BTC · !calc <expression> · !remind <minutes> <text> · !help' });
      return actions;
    }

    return actions; // ordinary chatter: nothing to do
  }

  /**
   * Handle one BTC price tick. Fires an alert when the price has moved more
   * than the configured threshold since the last alert reference price.
   * @param {{price:number, at:number}} tick
   * @returns {object[]} actions
   */
  handlePriceTick(tick) {
    const actions = [];
    this.lastPrice = { price: tick.price, at: tick.at };
    if (this.alertRefPrice === null) {
      this.alertRefPrice = tick.price;
      return actions;
    }
    const changePct = ((tick.price - this.alertRefPrice) / this.alertRefPrice) * 100;
    if (Math.abs(changePct) >= this.alertThresholdPct) {
      const arrow = changePct > 0 ? '📈' : '📉';
      actions.push({
        type: 'alert',
        text: `${arrow} BTC ALERT: ${changePct > 0 ? '+' : ''}${changePct.toFixed(2)}% — now $${tick.price.toLocaleString('en-US', { maximumFractionDigits: 2 })} (was $${this.alertRefPrice.toLocaleString('en-US', { maximumFractionDigits: 2 })}).`,
      });
      this.alertRefPrice = tick.price; // re-arm from the new level
    }
    return actions;
  }

  /**
   * Fire any reminders that are due at time `now`.
   * @returns {object[]} actions
   */
  tickClock(now) {
    const actions = [];
    const due = this.reminders.filter((r) => r.at <= now);
    this.reminders = this.reminders.filter((r) => r.at > now);
    for (const r of due) {
      actions.push({ type: 'send', text: `⏰ @${r.user} — reminder: ${r.text}` });
    }
    return actions;
  }
}

// --- Safe arithmetic evaluator (no eval) --------------------------------
// Supports + - * / % ^, parentheses, unary minus, decimals.
export function evaluateExpression(src) {
  if (!src || src.length > 100) throw new Error('bad expression');
  const tokens = tokenize(src);
  let pos = 0;

  const peek = () => tokens[pos];
  const next = () => tokens[pos++];

  function parseExpr() {
    let v = parseTerm();
    while (peek() === '+' || peek() === '-') {
      const op = next();
      const rhs = parseTerm();
      v = op === '+' ? v + rhs : v - rhs;
    }
    return v;
  }
  function parseTerm() {
    let v = parseFactor();
    while (peek() === '*' || peek() === '/' || peek() === '%') {
      const op = next();
      const rhs = parseFactor();
      if ((op === '/' || op === '%') && rhs === 0) throw new Error('div by zero');
      v = op === '*' ? v * rhs : op === '/' ? v / rhs : v % rhs;
    }
    return v;
  }
  function parseFactor() {
    let base = parseUnary();
    if (peek() === '^') {
      next();
      const exp = parseFactor(); // right-associative
      base = Math.pow(base, exp);
    }
    return base;
  }
  function parseUnary() {
    if (peek() === '-') { next(); return -parseUnary(); }
    if (peek() === '+') { next(); return parseUnary(); }
    return parsePrimary();
  }
  function parsePrimary() {
    const t = next();
    if (t === '(') {
      const v = parseExpr();
      if (next() !== ')') throw new Error('missing )');
      return v;
    }
    if (typeof t === 'number') return t;
    throw new Error('unexpected token');
  }

  const value = parseExpr();
  if (pos !== tokens.length) throw new Error('trailing tokens');
  if (!Number.isFinite(value)) throw new Error('non-finite');
  return value;
}

function tokenize(src) {
  const tokens = [];
  let i = 0;
  while (i < src.length) {
    const c = src[i];
    if (c === ' ' || c === '\t') { i++; continue; }
    if ('+-*/%^()'.includes(c)) { tokens.push(c); i++; continue; }
    if (/[0-9.]/.test(c)) {
      let j = i;
      while (j < src.length && /[0-9.]/.test(src[j])) j++;
      const n = Number(src.slice(i, j));
      if (Number.isNaN(n)) throw new Error('bad number');
      tokens.push(n);
      i = j;
      continue;
    }
    throw new Error(`illegal character: ${c}`);
  }
  return tokens;
}

function formatNumber(v) {
  return Number.isInteger(v) ? String(v) : String(Math.round(v * 1e8) / 1e8);
}
