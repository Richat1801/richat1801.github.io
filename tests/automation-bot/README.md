# Community Assistant + Crypto Price Alerter Bot

*Sample deliverable — a chat-community bot core in pure Node.js (zero dependencies, Node 18+).*

## What it does

- **Chat commands**
  - `!price BTC` — replies with the latest BTC price from the feed.
  - `!calc <expression>` — safe built-in calculator (`+ - * / % ^`, parentheses; no `eval`, so members can't run code).
  - `!remind <minutes> <text>` — the bot pings the member back when the timer is due.
  - `!help` — command list.
- **Auto-moderation** — links posted by *new* members (joined < 60 min ago, configurable) are deleted automatically. First offence: warning + strike. Second offence: 10-minute mute. Established members can post links freely.
- **Price alerts** — watches a BTC price feed and broadcasts an alert whenever the price moves more than **2%** (configurable) from the last alert level, up or down. After each alert it re-arms from the new price, so a slow grind doesn't spam the chat.

## Design: transport-agnostic core

`bot.mjs` contains all the logic and knows nothing about Telegram or Discord.
It consumes plain objects and returns plain *action* objects:

```js
bot.handleMessage({ id, user, text, at })  // -> [{type:'send',text}, {type:'delete',...}, ...]
bot.handlePriceTick({ price, at })         // -> [{type:'alert',text}] when the threshold is crossed
bot.tickClock(now)                         // -> due reminders as send actions
```

A platform adapter is a thin shell (~50 lines) that translates platform events
into these calls and executes the returned actions with the platform SDK.

## Try the demo (no network, no tokens)

```bash
node demo.mjs
```

`demo.mjs` runs the bot against a scripted stream of fake chat messages and
price ticks on a simulated clock and prints every action the bot takes.
See `demo-output.txt` for a captured run: commands answered, a spammer warned
then muted, a reminder delivered, and both a +2.89% pump alert and a −2.30%
dump alert fired.

## Connecting it for real (client setup)

1. **Create a bot account** on your platform and keep the token in an
   environment variable — never in source code:
   - *Telegram:* message **@BotFather** → `/newbot` → copy the token. Add the
     bot to your group and promote it to admin (it needs delete/mute rights).
   - *Discord:* Developer Portal → New Application → Bot → copy the token,
     enable the *Message Content* intent, invite the bot with
     `Send Messages` + `Manage Messages` + `Moderate Members` permissions.
2. **Write the adapter** for your platform: forward each incoming message to
   `handleMessage`, call `memberJoined` on join events, execute the returned
   actions (send/delete/warn/mute) with the platform API.
3. **Feed it prices:** poll a public price endpoint (e.g. CoinGecko or Binance
   public API) every 30–60 s and pass each price to `handlePriceTick`; call
   `tickClock(Date.now())` on the same timer so reminders fire on time.
4. **Run it:** `node your-adapter.mjs` under any process manager (pm2,
   systemd, Docker) on a small VPS.

## Configuration

Pass options to the constructor:

```js
new CommunityBot({
  alertThresholdPct: 2,    // % move that triggers a price alert
  newMemberWindowMin: 60,  // how long link moderation applies to new members
})
```

## Files

| File | Purpose |
|---|---|
| `bot.mjs` | The bot core (commands, moderation, price alerts, reminders) |
| `demo.mjs` | Offline scripted demo harness |
| `demo-output.txt` | Captured demo run — proof of behaviour |
