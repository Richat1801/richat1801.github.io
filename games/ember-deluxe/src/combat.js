// Match flow and combat resolution — one clear job: rounds, timer, hits,
// projectiles, meter, hitstop and the simple CPU opponent.
import { ARENA, MOVES } from './config.js';
import { attackBox, boxesOverlap, createFighter, hurtBox, STATES, stepFighter, takeHit } from './fighter.js';
import { addFlash, addShake, spawnDust, spawnSparks } from './particles.js';

export const PHASES = {
  TITLE: 'title', INTRO: 'intro', FIGHT: 'fight',
  ROUND_END: 'roundEnd', MATCH_END: 'matchEnd',
};

export function createMatch() {
  return {
    phase: PHASES.TITLE,
    phaseTime: 0,
    round: 1,
    timer: ARENA.roundTime,
    timerAcc: 0,
    hitstop: 0,
    slowmo: 0,
    banner: '',
    bannerSub: '',
    winner: null,
    vsCpu: false,
    projectiles: [],
    time: 0,
  };
}

export function startMatch(match, p1, p2, vsCpu) {
  match.phase = PHASES.INTRO;
  match.phaseTime = 0;
  match.round = 1;
  match.timer = ARENA.roundTime;
  match.vsCpu = vsCpu;
  match.projectiles = [];
  match.winner = null;
  resetPositions(p1, p2);
  p1.hp = 100; p2.hp = 100; p1.meter = 0; p2.meter = 0;
  p1.roundsWon = 0; p2.roundsWon = 0;
  match.banner = 'ROUND 1';
  match.bannerSub = 'KIRA vs SENA — first to 2 rounds';
}

export function resetPositions(p1, p2) {
  p1.x = 420; p1.y = ARENA.groundY; p1.vx = 0; p1.vy = 0; p1.state = STATES.IDLE; p1.attack = null; p1.onGround = true;
  p2.x = 860; p2.y = ARENA.groundY; p2.vx = 0; p2.vy = 0; p2.state = STATES.IDLE; p2.attack = null; p2.onGround = true;
}

function spawnProjectile(match, owner, foe) {
  const dir = owner.facing;
  match.projectiles.push({
    x: owner.x + dir * 60, y: owner.y - 110,
    vx: dir * 560, r: 16, owner, foe,
    color: owner.def.projColor, kind: owner.def.projectile, age: 0,
  });
}

function resolveHit(match, attacker, defender, box, particles, sfx) {
  const move = box.move;
  if (defender.state === STATES.KO) return;
  if (defender.blocking && defender.onGround && defender.facing === -attacker.facing) {
    // Blocked: chip damage, pushback, no hitstun.
    defender.hp = Math.max(0, defender.hp - 1);
    defender.vx = (defender.x < attacker.x ? -1 : 1) * 140;
    defender.meter = Math.min(100, defender.meter + 4);
    attacker.meter = Math.min(100, attacker.meter + 2);
    spawnSparks(particles, (attacker.x + defender.x) / 2, defender.y - 110, '#9fd8ff', 8, 220);
    sfx.block();
    match.hitstop = Math.max(match.hitstop, 0.05);
    return;
  }
  const dmg = takeHit(defender, move, attacker.x, particles, sfx, attacker.def.damageMul);
  attacker.meter = Math.min(100, attacker.meter + move.meter);
  defender.meter = Math.min(100, defender.meter + 6);
  const hx = defender.x - defender.facing * 20;
  spawnSparks(particles, hx, defender.y - 110, attacker.def.glow, 16, 380);
  spawnDust(particles, defender.x, ARENA.groundY, 5);
  addShake(particles, move.hitstop * 1.2);
  addFlash(particles, 0.08);
  match.hitstop = Math.max(match.hitstop, move.hitstop / 60);
  if (move.name === 'heavy') sfx.heavy();
  else sfx.jab();
  return dmg;
}

export function stepMatch(match, p1, p2, in1, in2, dt, particles, sfx) {
  match.time += dt;
  match.phaseTime += dt;

  if (match.phase === PHASES.INTRO) {
    if (match.phaseTime > 1.6) {
      match.phase = PHASES.FIGHT;
      match.phaseTime = 0;
      match.banner = 'FIGHT!';
      sfx.round();
    }
    return;
  }
  if (match.phase === PHASES.ROUND_END) {
    if (match.phaseTime > 2.2) {
      if (match.winner && match.winner.roundsWon >= 2) {
        match.phase = PHASES.MATCH_END;
        match.phaseTime = 0;
        match.banner = match.winner.def.name + ' WINS';
        match.bannerSub = 'Press Enter — rematch';
      } else {
        match.round += 1;
        match.timer = ARENA.roundTime;
        match.phase = PHASES.INTRO;
        match.phaseTime = 0;
        match.banner = 'ROUND ' + match.round;
        match.bannerSub = 'first to 2 rounds';
        p1.hp = 100; p2.hp = 100; p1.meter = 0; p2.meter = 0;
        resetPositions(p1, p2);
      }
    }
    return;
  }
  if (match.phase !== PHASES.FIGHT) return;

  // Round timer.
  match.timerAcc += dt;
  if (match.timerAcc >= 1) {
    match.timerAcc -= 1;
    match.timer -= 1;
  }
  if (match.timer <= 0) {
    endRound(match, p1, p2, p1.hp === p2.hp ? null : (p1.hp > p2.hp ? p1 : p2), particles, sfx, 'TIME UP');
    return;
  }

  // Hitstop freezes the fighters but not the particles.
  if (match.hitstop > 0) {
    match.hitstop -= dt;
    return;
  }
  const scale = match.slowmo > 0 ? 0.35 : 1;
  if (match.slowmo > 0) match.slowmo -= dt;
  const sdt = dt * scale;

  const fx = {
    sfx,
    dust: (x, y, n) => spawnDust(particles, x, y, n),
  };
  stepFighter(p1, in1, p2, sdt, fx);
  stepFighter(p2, in2, p1, sdt, fx);

  // Specials fire their projectile once, at the active frame.
  for (const f of [p1, p2]) {
    if (f.attack && f.attack.name === 'special' && !f.attack.fired) {
      const a = f.attack;
      if (a.t >= a.move.startup / 60) {
        a.fired = true;
        spawnProjectile(match, f, f === p1 ? p2 : p1);
      }
    }
  }

  // Melee hits.
  for (const [att, def] of [[p1, p2], [p2, p1]]) {
    const box = attackBox(att);
    if (!box || att.attack.hasHit) continue;
    if (boxesOverlap(box, hurtBox(def))) {
      att.attack.hasHit = true;
      resolveHit(match, att, def, box, particles, sfx);
    }
  }

  // Projectiles.
  for (const pr of match.projectiles) {
    pr.age += sdt;
    pr.x += pr.vx * sdt;
    if (Math.random() < 0.5) spawnDust(particles, pr.x, pr.y, 1);
    const def = pr.foe;
    const hitBox = { x: pr.x - pr.r, y: pr.y - pr.r, w: pr.r * 2, h: pr.r * 2 };
    if (def.state !== STATES.KO && boxesOverlap(hitBox, hurtBox(def))) {
      pr.dead = true;
      resolveHit(match, pr.owner, def, { move: MOVES.special, name: 'special' }, particles, sfx);
    }
    if (pr.x < 0 || pr.x > ARENA.width || pr.age > 2.5) pr.dead = true;
  }
  match.projectiles = match.projectiles.filter((pr) => !pr.dead);

  // KO check.
  if (p1.hp <= 0 || p2.hp <= 0) {
    const winner = p1.hp <= 0 ? p2 : p1;
    endRound(match, p1, p2, winner, particles, sfx, 'K.O.!');
  }
}

function endRound(match, p1, p2, winner, particles, sfx, banner) {
  match.phase = PHASES.ROUND_END;
  match.phaseTime = 0;
  match.banner = banner;
  if (winner) {
    winner.roundsWon += 1;
    winner.state = STATES.WIN;
    winner.stateTime = 0;
    winner.attack = null;
    const loser = winner === p1 ? p2 : p1;
    if (loser.hp <= 0) {
      loser.state = STATES.KO;
      loser.stateTime = 0;
      loser.attack = null;
      loser.vy = -420;
      loser.onGround = false;
    }
    match.winner = winner;
    match.bannerSub = winner.def.name + ' takes round ' + match.round;
    match.slowmo = 0.9;
    sfx.ko();
    addShake(particles, 10);
  } else {
    match.bannerSub = 'Draw — replay the round';
    match.winner = null;
  }
}

// ---- CPU opponent: reads the foe, picks an action each decision tick ----
export function cpuInput(me, foe, dt, memory) {
  memory.t -= dt;
  const dx = foe.x - me.x;
  const dist = Math.abs(dx);
  const dir = dx > 0 ? 1 : -1;
  const input = { left: false, right: false, jump: false, block: false, jab: false, heavy: false, special: false, dash: false };
  if (memory.t <= 0) {
    memory.t = 0.18 + Math.random() * 0.25;
    const r = Math.random();
    memory.plan = 'approach';
    if (dist < 110) {
      memory.plan = r < 0.45 ? 'jab' : r < 0.7 ? 'heavy' : r < 0.85 ? 'block' : 'special';
    } else if (dist < 320 && r < 0.3) {
      memory.plan = 'special';
    } else if (r < 0.12) {
      memory.plan = 'jump';
    }
    if (foe.attack && dist < 160 && r < 0.5) memory.plan = 'block';
  }
  const plan = memory.plan || 'approach';
  if (plan === 'approach') {
    if (dir > 0) input.right = true; else input.left = true;
  } else if (plan === 'jab') {
    if (dist > 95) { if (dir > 0) input.right = true; else input.left = true; }
    else input.jab = true;
  } else if (plan === 'heavy') {
    if (dist > 130) { if (dir > 0) input.right = true; else input.left = true; }
    else input.heavy = true;
  } else if (plan === 'special') {
    input.special = true;
  } else if (plan === 'block') {
    input.block = true;
  } else if (plan === 'jump') {
    input.jump = true;
    if (dir > 0) input.right = true; else input.left = true;
  }
  return input;
}

export function createCpuMemory() {
  return { t: 0, plan: 'approach' };
}
