// Keyboard + mouse input. Arrows/WASD move, Shift sneaks, Space dashes,
// Q tosses a corn decoy toward the mouse (or ahead), E gobbles, P pauses,
// R restarts, M mutes, Enter starts/continues. Clicks also activate buttons.
export class Input {
  constructor(canvas) {
    this.keys = new Set(); this.pressed = new Set();
    this.mouse = { x: 0, y: 0, clicked: false };
    this.scale = 1; this.offsetX = 0; this.offsetY = 0;
    window.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
      if (!e.repeat) this.pressed.add(e.key.toLowerCase());
      this.keys.add(e.key.toLowerCase());
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.key.toLowerCase()));
    canvas.addEventListener('mousemove', (e) => { const r = canvas.getBoundingClientRect(); this.mouse.x = (e.clientX - r.left) * (canvas.width / r.width); this.mouse.y = (e.clientY - r.top) * (canvas.height / r.height); });
    canvas.addEventListener('mousedown', (e) => { const r = canvas.getBoundingClientRect(); this.mouse.x = (e.clientX - r.left) * (canvas.width / r.width); this.mouse.y = (e.clientY - r.top) * (canvas.height / r.height); this.mouse.clicked = true; this.pressed.add('click'); });
    window.addEventListener('blur', () => { this.keys.clear(); });
  }
  axis() {
    let x = 0, y = 0;
    if (this.keys.has('a') || this.keys.has('arrowleft')) x -= 1;
    if (this.keys.has('d') || this.keys.has('arrowright')) x += 1;
    if (this.keys.has('w') || this.keys.has('arrowup')) y -= 1;
    if (this.keys.has('s') || this.keys.has('arrowdown')) y += 1;
    if (x && y) { x *= 0.7071; y *= 0.7071; }
    return { x, y };
  }
  sneak() { return this.keys.has('shift'); }
  was(key) { return this.pressed.has(key); }
  endFrame() { this.pressed.clear(); this.mouse.clicked = false; }
}
