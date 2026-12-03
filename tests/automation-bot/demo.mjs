// Demo harness — feeds the bot a scripted stream of fake chat messages and
// BTC price ticks on a simulated clock. No network, no tokens, no real APIs.
// Run:  node demo.mjs
import { CommunityBot } from './bot.mjs';

const T0 = Date.parse('2026-12-03T06:00:00Z'); // simulated "now" at start
const min = (n) => n * 60_000;

const bot = new CommunityBot({ alertThresholdPct: 2, newMemberWindowMin: 60 });

let msgId = 0;
function logActions(actions) {
  for (const a of actions) {
    if (a.type === 'send') console.log(`   BOT ➜ ${a.text}`);
    else if (a.type === 'alert') console.log(`   BOT 🚨 ${a.text}`);
    else if (a.type === 'delete') console.log(`   BOT 🗑️  deleted message #${a.messageId} (${a.reason})`);
    else if (a.type === 'warn') console.log(`   BOT ⚠️  warned @${a.user} (${a.reason})`);
    else if (a.type === 'mute') console.log(`   BOT 🔇 muted @${a.user} for ${a.minutes} min (${a.reason})`);
    else console.log(`   BOT ➜ ${JSON.stringify(a)}`);
  }
}

function say(at, user, text) {
  msgId++;
  console.log(`[${clock(at)}] @${user}: ${text}`);
  logActions(bot.handleMessage({ id: msgId, user, text, at }));
}

function tick(at, price) {
  console.log(`[${clock(at)}] 📊 BTC tick: $${price.toLocaleString('en-US')}`);
  logActions(bot.handlePriceTick({ price, at }));
}

function clockAdvance(at) {
  logActions(bot.tickClock(at));
}

function clock(at) {
  return new Date(at).toISOString().slice(11, 19) + 'Z';
}

console.log('=== Pocket Community Bot — scripted demo (simulated feed, no network) ===\n');

// Members: alice & bob joined long ago (established), mallory just joined (new).
bot.memberJoined('alice', T0 - 30 * 24 * 60 * min(1));
bot.memberJoined('bob', T0 - 10 * 24 * 60 * min(1));
bot.memberJoined('mallory', T0 - min(2));
console.log('Members: @alice (30 days), @bob (10 days), @mallory (joined 2 minutes ago)\n');

console.log('--- Price feed warms up ---');
tick(T0, 97000);
tick(T0 + min(1), 97450);
tick(T0 + min(2), 97900);

console.log('\n--- Commands ---');
say(T0 + min(3), 'alice', '!price BTC');
say(T0 + min(3) + 5000, 'bob', '!calc 12 * (3 + 4) / 2');
say(T0 + min(3) + 9000, 'alice', '!calc 0.15 * 240000');
say(T0 + min(4), 'bob', '!remind 5 check the oven');
say(T0 + min(4) + 4000, 'alice', '!help');

console.log('\n--- Spam moderation: new member posts links ---');
say(T0 + min(5), 'mallory', 'hey guys check this out https://totally-legit-airdrop.example.com claim now!!');
say(T0 + min(6), 'mallory', 'sorry, one more: www.free-btc-doubler.example.net');
say(T0 + min(6) + 3000, 'alice', 'lol classic. anyway here is that article https://example.com/news (established member — allowed)');

console.log('\n--- Price action: BTC pumps >2% ---');
tick(T0 + min(7), 98500);
tick(T0 + min(8), 99800); // +2.89% vs 97,000 reference → alert fires, re-arms at 99,800
tick(T0 + min(9), 100400); // +0.6% vs new reference → no alert

console.log('\n--- Reminder comes due ---');
console.log(`[${clock(T0 + min(9) + 30000)}] ⏱️  clock reaches bob's reminder time`);
clockAdvance(T0 + min(9) + 30000);

console.log('\n--- Price action: BTC dumps >2% ---');
tick(T0 + min(11), 97500); // -2.30% vs 99,800 reference → alert fires

console.log('\n--- Wrap-up ---');
say(T0 + min(12), 'alice', '!price BTC');

console.log('\n=== Demo finished ===');
