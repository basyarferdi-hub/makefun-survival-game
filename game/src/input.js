// Input: keyboard + mouse, in one place. Keys are the game's verbs:
// WASD/arrows move, E gathers, C crafts, Space swings the axe, 1 eats a
// coconut, M mutes, Enter starts. Clicks hit resources, buttons and beasts.
export function createInput(canvas) {
  const input = {
    left: false, right: false, up: false, down: false,
    gather: false, swing: false,
    mouseX: 0, mouseY: 0, clicked: null,
  };
  const keyMap = {
    KeyA: 'left', ArrowLeft: 'left',
    KeyD: 'right', ArrowRight: 'right',
    KeyW: 'up', ArrowUp: 'up',
    KeyS: 'down', ArrowDown: 'down',
    KeyE: 'gather',
  };
  const down = (e) => {
    const k = keyMap[e.code];
    if (k) { input[k] = true; e.preventDefault(); }
    if (e.code === 'Space') { input.swing = true; e.preventDefault(); }
  };
  const up = (e) => {
    const k = keyMap[e.code];
    if (k) input[k] = false;
  };
  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);
  canvas.addEventListener('mousemove', (e) => {
    const r = canvas.getBoundingClientRect();
    input.mouseX = (e.clientX - r.left) * (canvas.width / r.width);
    input.mouseY = (e.clientY - r.top) * (canvas.height / r.height);
  });
  canvas.addEventListener('mousedown', (e) => {
    const r = canvas.getBoundingClientRect();
    const x = (e.clientX - r.left) * (canvas.width / r.width);
    const y = (e.clientY - r.top) * (canvas.height / r.height);
    input.clicked = { x, y, t: performance.now() };
  });
  return input;
}
