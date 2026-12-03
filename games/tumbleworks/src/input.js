// Tumbleworks input: pointer (mouse + touch) and keyboard for the sandbox.
// Drag grabs and throws bodies on a spring, spawn tools place pieces,
// pin joins two bodies, bomb blasts, erase removes. All coordinates are
// mapped from the page into the game's 1280x800 logical space.

import { WORLD_HEIGHT, WORLD_WIDTH } from './presets.js';

function toLogical(canvas, clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((clientX - rect.left) / rect.width) * WORLD_WIDTH,
    y: ((clientY - rect.top) / rect.height) * WORLD_HEIGHT,
  };
}

function localPoint(body, worldPoint) {
  const dx = worldPoint.x - body.x;
  const dy = worldPoint.y - body.y;
  const c = Math.cos(-body.angle);
  const s = Math.sin(-body.angle);
  return { x: dx * c - dy * s, y: dx * s + dy * c };
}

export function createInput(canvas, api) {
  const mouse = { x: 0, y: 0, down: false };
  let dragSpring = null;
  let pinFirst = null;
  let ghostAngle = 0;

  function onMove(event) {
    const point = toLogical(canvas, event.clientX, event.clientY);
    mouse.x = point.x;
    mouse.y = point.y;
    if (dragSpring) {
      dragSpring.target = point;
      dragSpring.history.push({ ...point, at: performance.now() });
      if (dragSpring.history.length > 6) dragSpring.history.shift();
    }
  }

  function onDown(event) {
    const point = toLogical(canvas, event.clientX, event.clientY);
    mouse.x = point.x;
    mouse.y = point.y;
    mouse.down = true;
    const tool = api.tool();
    if (tool === 'drag') {
      const body = api.pickBody(point.x, point.y);
      if (body && !body.isStatic) {
        dragSpring = { body, local: localPoint(body, point), target: point, history: [{ ...point, at: performance.now() }] };
      }
    } else if (tool.startsWith('spawn:')) {
      api.spawn(tool.slice(6), point.x, point.y, ghostAngle);
    } else if (tool === 'pin') {
      const body = api.pickBody(point.x, point.y);
      if (!body || body.isStatic) return;
      if (!pinFirst) {
        pinFirst = { body, local: localPoint(body, point) };
        api.announce('First pin point set — click a second body to join it.');
      } else if (body !== pinFirst.body) {
        api.pin(pinFirst.body, body, pinFirst.local, localPoint(body, point));
        pinFirst = null;
      }
    } else if (tool === 'bomb') {
      api.explode(point.x, point.y);
    } else if (tool === 'erase') {
      const body = api.pickBody(point.x, point.y);
      if (body && !body.isStatic) api.erase(body);
    }
  }

  function onUp() {
    mouse.down = false;
    if (dragSpring) {
      const history = dragSpring.history;
      if (history.length >= 2) {
        const first = history[0];
        const last = history[history.length - 1];
        const dt = Math.max(1, last.at - first.at) / 1000;
        const body = dragSpring.body;
        body.vx += ((last.x - first.x) / dt) * 0.35;
        body.vy += ((last.y - first.y) / dt) * 0.35;
      }
      dragSpring = null;
    }
  }

  function onKey(event) {
    if (event.target && (event.target.tagName === 'INPUT' || event.target.tagName === 'TEXTAREA')) return;
    const key = event.key.toLowerCase();
    if (key === ' ') {
      event.preventDefault();
      api.togglePause();
    } else if (key === 'r') {
      ghostAngle += Math.PI / 12;
    } else if (key === 'g') {
      api.toggleGravity();
    } else if (key === 'c') {
      api.clearWorld();
    } else if (key === 'q') {
      api.quake();
    } else if (key === 'd') {
      api.setTool('drag');
    } else if (key === 'p') {
      api.setTool('pin');
    } else if (key === 'b') {
      api.setTool('bomb');
    } else if (key === 'e') {
      api.setTool('erase');
    } else if (key >= '1' && key <= '7') {
      api.setTool(`spawn:${api.pieceId(Number(key) - 1)}`);
    }
  }

  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerdown', onDown);
  window.addEventListener('pointerup', onUp);
  window.addEventListener('pointercancel', onUp);
  window.addEventListener('keydown', onKey);

  return {
    mouse,
    get dragSpring() {
      return dragSpring;
    },
    get ghostAngle() {
      return ghostAngle;
    },
    resetPin() {
      pinFirst = null;
    },
  };
}
