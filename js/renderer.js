import { SIMULATION_CONFIG } from './config.js';
import { hexToHSL, hexToRGBA } from './color.js';
import { OrbitCamera } from './camera.js';
import { drawBoidShape } from './shapes.js';

export class BoidRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.camera = new OrbitCamera(canvas);

    this.width = 0;
    this.height = 0;
    this.dpr = 1;
    this.flapTime = 0;

    window.addEventListener('resize', () => this.resize());
    this.resize();
  }

  resize() {
    this.dpr = window.devicePixelRatio || 1;
    this.width = this.canvas.clientWidth;
    this.height = this.canvas.clientHeight;
    this.canvas.width = this.width * this.dpr;
    this.canvas.height = this.height * this.dpr;
  }

  projectPoint(x, y, z) {
    return this.camera.project(x, y, z, this.width, this.height);
  }

  drawWireframeBox(cx, cy, cz, halfSize) {
    const corners = [];
    for (let i = 0; i < 8; i++) {
      corners.push(
        this.projectPoint(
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

  computeBoidStrokeStyle(boid, speed, depthAlpha, baseHSL, colorMode) {
    const { minSpeed, maxSpeed } = SIMULATION_CONFIG;
    let hue = baseHSL[0];

    if (colorMode === 'heading') {
      hue += (boid.vy / speed) * 60 + (boid.vx / speed) * 40;
    } else if (colorMode === 'speed') {
      hue += ((speed - minSpeed) / (maxSpeed - minSpeed)) * 120;
    } else if (colorMode === 'depth') {
      hue += (1 - depthAlpha) * 120;
    } else if (colorMode === 'rainbow') {
      hue = Math.atan2(boid.vz, boid.vx) * (180 / Math.PI) + 180;
    }

    const saturation = colorMode === 'solid' ? baseHSL[1] : Math.max(baseHSL[1], 70);
    const lightness = Math.min(95, baseHSL[2] * (0.75 + depthAlpha * 0.35));

    return `hsla(${hue}, ${saturation}%, ${lightness}%, ${depthAlpha})`;
  }

  render(simulation, options) {
    const { ctx } = this;
    const { worldHalfSize } = SIMULATION_CONFIG;

    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, this.width, this.height);
    ctx.lineCap = 'round';

    // 1. World outer bounding box
    ctx.strokeStyle = 'rgba(160, 180, 255, 0.35)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    this.drawWireframeBox(0, 0, 0, worldHalfSize);
    ctx.stroke();

    // 2. Octree leaf nodes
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
      projected: this.projectPoint(boid.x, boid.y, boid.z),
    }));

    projectedBoids.sort((a, b) => a.projected.depthZ - b.projected.depthZ);

    const projectFn = (x, y, z) => this.projectPoint(x, y, z);

    for (const { boid, projected } of projectedBoids) {
      const speed = Math.hypot(boid.vx, boid.vy, boid.vz) || 1;
      const depthAlpha = Math.max(0.25, Math.min(1, 0.65 + projected.depthZ / 300));

      ctx.strokeStyle = this.computeBoidStrokeStyle(
        boid,
        speed,
        depthAlpha,
        baseHSL,
        options.colorMode
      );

      drawBoidShape(ctx, boid, projected, speed, options.shape, this.flapTime, projectFn);
    }
  }
}
