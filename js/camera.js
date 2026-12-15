import { CAMERA_CONFIG } from './config.js';

export class OrbitCamera {
  constructor(canvas) {
    this.canvas = canvas;
    this.yaw = CAMERA_CONFIG.initialYaw;
    this.pitch = CAMERA_CONFIG.initialPitch;
    this.zoom = CAMERA_CONFIG.initialZoom;

    this.isDragging = false;
    this.lastPointerX = 0;
    this.lastPointerY = 0;

    this.bindInputEvents();
  }

  bindInputEvents() {
    this.canvas.addEventListener('pointerdown', (e) => {
      this.isDragging = true;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
      this.canvas.setPointerCapture(e.pointerId);
    });

    this.canvas.addEventListener('pointerup', () => {
      this.isDragging = false;
    });

    this.canvas.addEventListener('pointermove', (e) => {
      if (!this.isDragging) return;
      this.yaw += (e.clientX - this.lastPointerX) * 0.006;
      this.pitch = Math.max(
        -CAMERA_CONFIG.maxPitch,
        Math.min(CAMERA_CONFIG.maxPitch, this.pitch + (e.clientY - this.lastPointerY) * 0.006)
      );
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
    });

    this.canvas.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        const zoomFactor = e.deltaY < 0 ? 1.08 : 0.92;
        this.zoom = Math.max(CAMERA_CONFIG.minZoom, Math.min(CAMERA_CONFIG.maxZoom, this.zoom * zoomFactor));
      },
      { passive: false }
    );
  }

  /**
   * Projects a 3D world point onto 2D viewport coordinates.
   */
  project(x, y, z, viewportWidth, viewportHeight) {
    const cosYaw = Math.cos(this.yaw);
    const sinYaw = Math.sin(this.yaw);
    const cosPitch = Math.cos(this.pitch);
    const sinPitch = Math.sin(this.pitch);

    const x1 = x * cosYaw - z * sinYaw;
    const z1 = x * sinYaw + z * cosYaw;

    const y1 = y * cosPitch - z1 * sinPitch;
    const z2 = y * sinPitch + z1 * cosPitch;

    const perspectiveDist = CAMERA_CONFIG.distance - z2;
    const scale =
      (Math.min(viewportWidth, viewportHeight) * 1.05 * this.zoom) /
      Math.max(perspectiveDist, 20);

    return {
      x: viewportWidth / 2 + x1 * scale,
      y: viewportHeight / 2 - y1 * scale,
      scale,
      depthZ: z2,
    };
  }
}
