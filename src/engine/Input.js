export class Input {
  constructor(ui) {
    this.ui = ui;
    this.direction = { x: 0, y: 0, lengthSq() { return this.x * this.x + this.y * this.y; } };
    this.sprinting = false; this.actions = new Set(); this.curve = 0;
    this.keys = new Set();
    this.base = document.querySelector('#joystick-base');
    this.knob = document.querySelector('#joystick-knob');
    this.pointer = null;
    this.bindJoystick();
    document.querySelectorAll('.action-button').forEach(button => {
      const action = button.dataset.action;
      button.addEventListener('pointerdown', event => {
        event.preventDefault(); button.setPointerCapture(event.pointerId);
        if (action === 'sprint') this.sprinting = true;
        else if (action === 'shoot') this.actions.add('shoot');
        else this.actions.add(action);
      });
      const release = () => { if (action === 'sprint') this.sprinting = false; };
      button.addEventListener('pointerup', release);
      button.addEventListener('pointercancel', release);
    });
    window.addEventListener('keydown', event => {
      this.keys.add(event.code);
      if (event.code === 'Space') { event.preventDefault(); this.actions.add('shoot'); }
      if (event.code === 'KeyX') this.actions.add('pass');
      if (event.code === 'KeyC') this.actions.add('through');
      if (event.code === 'KeyV') this.actions.add('tackle');
      if (event.code === 'KeyQ') this.actions.add('switch');
      if (event.code === 'ShiftLeft' || event.code === 'ShiftRight') this.sprinting = true;
    });
    window.addEventListener('keyup', event => {
      this.keys.delete(event.code);
      if (event.code === 'ShiftLeft' || event.code === 'ShiftRight') this.sprinting = false;
    });
  }

  bindJoystick() {
    const set = event => {
      const bounds = this.base.getBoundingClientRect();
      const cx = bounds.left + bounds.width / 2, cy = bounds.top + bounds.height / 2;
      const dx = event.clientX - cx, dy = event.clientY - cy;
      const radius = bounds.width * 0.32;
      const length = Math.min(1, Math.hypot(dx, dy) / radius);
      const angle = Math.atan2(dy, dx);
      this.direction.x = Math.cos(angle) * length;
      this.direction.y = Math.sin(angle) * length;
      this.knob.style.transform = `translate(${this.direction.x * radius}px, ${this.direction.y * radius}px)`;
    };
    this.base.addEventListener('pointerdown', event => {
      this.pointer = event.pointerId; this.base.setPointerCapture(event.pointerId); set(event);
    });
    this.base.addEventListener('pointermove', event => { if (event.pointerId === this.pointer) set(event); });
    const reset = () => { this.pointer = null; this.direction.x = 0; this.direction.y = 0; this.knob.style.transform = 'translate(0, 0)'; };
    this.base.addEventListener('pointerup', reset);
    this.base.addEventListener('pointercancel', reset);
  }

  consume(action) {
    const keyboard = { pass: 'KeyX', through: 'KeyC', shoot: 'Space', tackle: 'KeyV', switch: 'KeyQ' };
    const keys = this.keys;
    const triggered = this.actions.has(action) || Boolean(keyboard[action] && keys.has(keyboard[action]));
    if (triggered) {
      this.actions.delete(action);
      if (keyboard[action]) keys.delete(keyboard[action]);
    }
    if (action === 'shoot' && triggered && [...keys].some(key => key.startsWith('Arrow'))) {
      const key = [...keys].find(value => value.startsWith('Arrow'));
      this.curve = key === 'ArrowLeft' ? -0.7 : key === 'ArrowRight' ? 0.7 : 0;
    }
    return triggered;
  }

  refresh() {
    if (this.pointer !== null) return;
    const left = this.keys.has('KeyA') || this.keys.has('ArrowLeft');
    const right = this.keys.has('KeyD') || this.keys.has('ArrowRight');
    const up = this.keys.has('KeyW') || this.keys.has('ArrowUp');
    const down = this.keys.has('KeyS') || this.keys.has('ArrowDown');
    const x = Number(right) - Number(left);
    const y = Number(down) - Number(up);
    const length = Math.hypot(x, y) || 1;
    this.direction.x = x / length;
    this.direction.y = y / length;
  }
}
