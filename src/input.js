const PREVENT_SCROLL_KEYS = ['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];

export class Input {
  constructor(canvas) {
    this.keysDown = new Set();
    this.keysPressed = new Set();
    this.mouseDX = 0;
    this.mouseDY = 0;
    this.dragging = false;

    window.addEventListener('keydown', (event) => {
      if (PREVENT_SCROLL_KEYS.includes(event.code)) {
        event.preventDefault();
      }
      if (!event.repeat) {
        this.keysPressed.add(event.code);
      }
      this.keysDown.add(event.code);
    });

    window.addEventListener('keyup', (event) => {
      this.keysDown.delete(event.code);
    });

    window.addEventListener('blur', () => {
      this.keysDown.clear();
    });

    canvas.addEventListener('pointerdown', () => {
      this.dragging = true;
    });

    window.addEventListener('pointerup', () => {
      this.dragging = false;
    });

    window.addEventListener('pointermove', (event) => {
      if (!this.dragging) return;
      this.mouseDX += event.movementX;
      this.mouseDY += event.movementY;
    });
  }

  isDown(...codes) {
    for (let i = 0; i < codes.length; i++) {
      if (this.keysDown.has(codes[i])) return true;
    }
    return false;
  }

  wasPressed(code) {
    return this.keysPressed.has(code);
  }

  endFrame() {
    this.keysPressed.clear();
    this.mouseDX = 0;
    this.mouseDY = 0;
  }
}
