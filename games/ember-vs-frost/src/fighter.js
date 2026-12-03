// Fighter state — one clear job: one fighter's body, state machine and
// animation pose. Combat rules (damage, hitboxes) live in combat.js.
import { ARENA, FIGHTERS, GRAVITY, MOVES, WALK_SPEED, JUMP_SPEED, DASH_SPEED } from './config.js';

export const STATES = {
  IDLE: 'idle', WALK: 'walk', JUMP: 'jump', CROUCH: 'crouch',
  BLOCK: 'block', ATTACK: 'attack', HIT: 'hit', KO: 'ko', WIN: 'win',
};

export function createFighter(id, side, x) {
  const def = FIGHTERS[id];
  return {
    id, def, side, // side: 1 faces right, -1 faces left
    x, y: ARENA.groundY, vx: 0, vy: 0,
    width: 64, height: 150,
    hp: 100, meter: 0,
    state: STATES.IDLE, stateTime: 0, attack: null, attackHasHit: false,
    roundsWon: 0, facing: side,
    walkPhase: 0, onGround: true, dashTime: 0, dashCooldown: 0,
    blocking: false, crouching: false,
  };
}

export function startAttack(f, moveName) {
  const move = MOVES[moveName];
  f.attack = { name: moveName, move, t: 0, hasHit: false };
  f.state = STATES.ATTACK;
  f.stateTime = 0;
  f.vx = 0;
}

export function takeHit(f, move, fromX, particles, sfx, damageMul = 1) {
  const dmg = Math.round(move.damage * damageMul);
  f.hp = Math.max(0, f.hp - dmg);
  f.state = STATES.HIT;
  f.stateTime = 0;
  f.attack = null;
  const dir = f.x < fromX ? -1 : 1;
  f.vx = dir * move.knockback;
  f.vy = -60;
  f.onGround = false;
  return dmg;
}

export function stepFighter(f, input, foe, dt, fx) {
  f.stateTime += dt;
  f.dashCooldown = Math.max(0, f.dashCooldown - dt);
  const speed = WALK_SPEED * f.def.speed;

  // Hitstun / attack lockout: the fighter cannot act.
  if (f.state === STATES.HIT) {
    if (f.stateTime > 0.28) { f.state = STATES.IDLE; f.stateTime = 0; }
  } else if (f.state === STATES.ATTACK) {
    const a = f.attack;
    a.t += dt;
    const total = (a.move.startup + a.move.active + a.move.recovery) / 60;
    if (a.t >= total) { f.attack = null; f.state = STATES.IDLE; f.stateTime = 0; }
  } else if (f.state === STATES.KO || f.state === STATES.WIN) {
    // frozen in pose
  } else {
    f.blocking = !!input.block && f.onGround;
    f.crouching = !!input.block && f.onGround;
    if (f.blocking) {
      f.state = STATES.BLOCK;
      f.vx = 0;
    } else if (!f.onGround) {
      f.state = STATES.JUMP;
    } else if (input.left || input.right) {
      f.state = STATES.WALK;
      const dir = input.left ? -1 : 1;
      f.vx = dir * speed;
      f.walkPhase += dt * 10;
    } else {
      f.state = STATES.IDLE;
      f.vx = 0;
    }

    if (input.jump && f.onGround && !f.blocking) {
      f.vy = -JUMP_SPEED * f.def.jumpMul;
      f.onGround = false;
      fx.sfx.jump();
    }
    if (input.dash && f.dashCooldown <= 0 && f.onGround && !f.blocking) {
      const dir = input.left ? -1 : (input.right ? 1 : f.facing);
      f.vx = dir * DASH_SPEED;
      f.dashTime = 0.16;
      f.dashCooldown = 0.6;
      fx.dust(f.x, ARENA.groundY, 6);
    }
    if (f.onGround && !f.blocking) {
      if (input.jab) { fx.sfx.jab(); startAttack(f, 'jab'); }
      else if (input.heavy) { fx.sfx.heavy(); startAttack(f, 'heavy'); }
      else if (input.special && f.meter >= MOVES.special.cost) {
        f.meter -= MOVES.special.cost;
        fx.sfx.special();
        startAttack(f, 'special');
      }
    }
  }

  // Physics.
  if (!f.onGround) f.vy += GRAVITY * dt;
  if (f.dashTime > 0) f.dashTime -= dt;
  f.x += f.vx * dt;
  f.y += f.vy * dt;
  if (f.y >= ARENA.groundY) {
    if (!f.onGround && f.vy > 300) fx.dust(f.x, ARENA.groundY, 4);
    f.y = ARENA.groundY;
    f.vy = 0;
    f.onGround = true;
  }
  f.x = Math.max(ARENA.leftWall, Math.min(ARENA.rightWall, f.x));

  // Face the foe.
  if (foe) f.facing = foe.x >= f.x ? 1 : -1;

  // Body push: fighters cannot pass through each other.
  if (foe) {
    const dx = foe.x - f.x;
    const overlap = (f.width * 0.8) - Math.abs(dx);
    if (Math.abs(dx) < f.width * 0.8 && Math.abs(f.y - foe.y) < 120) {
      const push = overlap / 2 * (dx >= 0 ? -1 : 1);
      f.x += push;
      foe.x -= push;
    }
  }
}

// Attack hitbox while the move is in its active frames, in world space.
export function attackBox(f) {
  if (!f.attack) return null;
  const a = f.attack;
  const start = a.move.startup / 60;
  const end = (a.move.startup + a.move.active) / 60;
  if (a.t < start || a.t >= end) return null;
  const reach = a.move.range;
  const x0 = f.facing === 1 ? f.x + 10 : f.x - 10 - reach;
  return { x: x0, y: f.y - 130, w: reach, h: 110, move: a.move, name: a.name, owner: f };
}

// Body hurtbox, in world space.
export function hurtBox(f) {
  const crouch = f.crouching || f.state === STATES.CROUCH;
  return { x: f.x - 32, y: f.y - (crouch ? 110 : 150), w: 64, h: crouch ? 110 : 150 };
}

export function boxesOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}
