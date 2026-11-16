import { WORLD_HALF_SIZE, MIN_SPEED, MAX_SPEED } from './simulation.js';
import { hexToHSL, hexToRGBA } from './utils.js';

const CAMERA_DISTANCE = 420;
const TWO_PI = Math.PI * 2;

export class BoidRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');

    this.width = 0;
    this.height = 0;
    this.dpr = 1;

    // Camera orbit state
    this.yaw = 0.6;
    this.pitch = 0.35;
    this.zoom = 1;
    this.isDragging = false;
    this.lastPointerX = 0;
    this.lastPointerY = 0;

    this.flapTime = 0;

    this.bindEvents();
    this.resize();
  }

  bindEvents() {
    window.addEventListener('resize', () => this.resize());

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
      this.pitch = Math.max(-1.4, Math.min(1.4, this.pitch + (e.clientY - this.lastPointerY) * 0.006));
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
    });

    this.canvas.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        const zoomFactor = e.deltaY < 0 ? 1.08 : 0.92;
        this.zoom = Math.max(0.4, Math.min(2.5, this.zoom * zoomFactor));
      },
      { passive: false }
    );
  }

  resize() {
    this.dpr = window.devicePixelRatio || 1;
    this.width = this.canvas.clientWidth;
    this.height = this.canvas.clientHeight;
    this.canvas.width = this.width * this.dpr;
    this.canvas.height = this.height * this.dpr;
  }

  /**
   * Projects a 3D world point onto 2D screen coordinates.
   * Returns { x, y, scale, depthZ }.
   */
  project(x, y, z) {
    const cosYaw = Math.cos(this.yaw);
    const sinYaw = Math.sin(this.yaw);
    const cosPitch = Math.cos(this.pitch);
    const sinPitch = Math.sin(this.pitch);

    // Rotate around Y axis (yaw)
    const x1 = x * cosYaw - z * sinYaw;
    const z1 = x * sinYaw + z * cosYaw;

    // Rotate around X axis (pitch)
    const y1 = y * cosPitch - z1 * sinPitch;
    const z2 = y * sinPitch + z1 * cosPitch;

    const perspectiveDist = CAMERA_DISTANCE - z2;
    const scale = (Math.min(this.width, this.height) * 1.05 * this.zoom) / Math.max(perspectiveDist, 20);

    return {
      x: this.width / 2 + x1 * scale,
      y: this.height / 2 - y1 * scale,
      scale,
      depthZ: z2,
    };
  }

  /**
   * Queues wireframe edges for a 3D cube into the current canvas path.
   */
  drawWireframeBox(cx, cy, cz, halfSize) {
    const corners = [];
    for (let i = 0; i < 8; i++) {
      corners.push(
        this.project(
          cx + (i & 1 ? halfSize : -halfSize),
          cy + (i & 2 ? halfSize : -halfSize),
          cz + (i & 4 ? halfSize : -halfSize)
        )
      );
    }

    for (let i = 0; i < 8; i++) {
      for (const axisBit of [1, 2, 4]) {
        if (!(i & axisBit)) {
          this.ctx.moveTo(corners[i].x, corners[i].y);
          this.ctx.lineTo(corners[i | axisBit].x, corners[i | axisBit].y);
        }
      }
    }
  }

  /**
   * Draws an individual boid using its projected screen position and chosen shape style.
   */
  drawBoidShape(boid, projected, speed, shape) {
    const { ctx } = this;
    const { x: screenX, y: screenY, scale } = projected;

    // Unit forward direction vector
    const dirX = boid.vx / speed;
    const dirY = boid.vy / speed;
    const dirZ = boid.vz / speed;

    if (shape === 'dot') {
      ctx.fillStyle = ctx.strokeStyle;
      ctx.beginPath();
      ctx.arc(screenX, screenY, Math.max(1.2, scale * 1.8), 0, TWO_PI);
      ctx.fill();
      return;
    }

    if (shape === 'line') {
      const tail = this.project(boid.x - dirX * 7, boid.y - dirY * 7, boid.z - dirZ * 7);
      ctx.lineWidth = Math.max(1, scale * 0.036);
      ctx.beginPath();
      ctx.moveTo(tail.x, tail.y);
      ctx.lineTo(screenX, screenY);
      ctx.stroke();
      return;
    }

    // Construct local orthonormal basis (forward = dir, right = side, up = up)
    let sideX = -dirZ;
    let sideZ = dirX;
    const sideLen = Math.hypot(sideX, sideZ);

    if (sideLen < 1e-3) {
      sideX = 1;
      sideZ = 0;
    } else {
      sideX /= sideLen;
      sideZ /= sideLen;
    }

    const upX = -sideZ * dirY;
    const upY = sideZ * dirX - sideX * dirZ;
    const upZ = sideX * dirY;

    const localToScreen = (forward, side, up) =>
      this.project(
        boid.x + dirX * forward + sideX * side + upX * up,
        boid.y + dirY * forward + upY * up,
        boid.z + dirZ * forward + sideZ * side + upZ * up
      );

    const fillPolygon = (...points) => {
      ctx.beginPath();
      points.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
      ctx.closePath();
      ctx.fill();
    };

    ctx.fillStyle = ctx.strokeStyle;

    if (shape === 'arrow') {
      fillPolygon(
        localToScreen(5, 0, 0),
        localToScreen(-5, 3, 0),
        localToScreen(-3, 0, 0),
        localToScreen(-5, -3, 0)
      );
    } else if (shape === 'cone') {
      const tip = localToScreen(5, 0, 0);
      const baseA = localToScreen(-4, 2.6, 0);
      const baseB = localToScreen(-4, -1.3, 2.25);
      const baseC = localToScreen(-4, -1.3, -2.25);
      const baseAlpha = ctx.globalAlpha;

      ctx.globalAlpha = baseAlpha * 0.55;
      fillPolygon(tip, baseA, baseB);
      ctx.globalAlpha = baseAlpha * 0.8;
      fillPolygon(tip, baseB, baseC);
      ctx.globalAlpha = baseAlpha;
      fillPolygon(tip, baseC, baseA);
    } else if (shape === 'bird') {
      const flapOffset = Math.sin(this.flapTime + boid.wingPhase) * 4;
      const center = localToScreen(1, 0, 0);
      const head = localToScreen(4, 0, 0);
      const tail = localToScreen(-4, 0, 0);
      const leftWing = localToScreen(-3, 6, flapOffset);
      const rightWing = localToScreen(-3, -6, flapOffset);

      ctx.lineWidth = Math.max(1, scale * 0.03);
      ctx.beginPath();
      ctx.moveTo(leftWing.x, leftWing.y);
      ctx.lineTo(center.x, center.y);
      ctx.lineTo(rightWing.x, rightWing.y);
      ctx.moveTo(tail.x, tail.y);
      ctx.lineTo(head.x, head.y);
      ctx.stroke();
    }
  }

  /**
   * Renders the full scene (bounding box, octree grid, and depth-sorted boids).
   */
  render(simulation, options) {
    const { ctx } = this;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, this.width, this.height);
    ctx.lineCap = 'round';

    // 1. World outer bounding box
    ctx.strokeStyle = 'rgba(160, 180, 255, 0.35)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    this.drawWireframeBox(0, 0, 0, WORLD_HALF_SIZE);
    ctx.stroke();

    // 2. Octree leaf partitions
    if (options.showOctree && simulation.octree) {
      ctx.strokeStyle = hexToRGBA(options.treeColor, 0.2);
      ctx.lineWidth = 1;
      ctx.beginPath();
      simulation.octree.forEachLeaf((node) => {
        this.drawWireframeBox(node.centerX, node.centerY, node.centerZ, node.halfSize);
      });
      ctx.stroke();
    }

    // 3. Depth-sort boids back-to-front (Painter's algorithm)
    const baseHSL = hexToHSL(options.boidColor);
    const projectedBoids = simulation.boids.map((boid) => ({
      boid,
      projected: this.project(boid.x, boid.y, boid.z),
    }));

    projectedBoids.sort((a, b) => a.projected.depthZ - b.projected.depthZ);

    for (const { boid, projected } of projectedBoids) {
      const speed = Math.hypot(boid.vx, boid.vy, boid.vz) || 1;
      const depthAlpha = Math.max(0.25, Math.min(1, 0.65 + projected.depthZ / 300));

      let hue = baseHSL[0];
      if (options.colorMode === 'heading') {
        hue += (boid.vy / speed) * 60 + (boid.vx / speed) * 40;
      } else if (options.colorMode === 'speed') {
        hue += ((speed - MIN_SPEED) / (MAX_SPEED - MIN_SPEED)) * 120;
      } else if (options.colorMode === 'depth') {
        hue += (1 - depthAlpha) * 120;
      } else if (options.colorMode === 'rainbow') {
        hue = Math.atan2(boid.vz, boid.vx) * (180 / Math.PI) + 180;
      }

      const saturation = options.colorMode === 'solid' ? baseHSL[1] : Math.max(baseHSL[1], 70);
      const lightness = Math.min(95, baseHSL[2] * (0.75 + depthAlpha * 0.35));

      ctx.strokeStyle = `hsla(${hue}, ${saturation}%, ${lightness}%, ${depthAlpha})`;
      this.drawBoidShape(boid, projected, speed, options.shape);
    }
  }
}
