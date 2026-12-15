import { BoidSimulation } from './simulation.js';
import { BoidRenderer } from './renderer.js';
import { UIController } from './ui.js';
import { CAMERA_CONFIG } from './config.js';

const canvas = document.getElementById('simulationCanvas');
const simulation = new BoidSimulation();
const renderer = new BoidRenderer(canvas);
const ui = new UIController(simulation);

simulation.setBoidCount(ui.initialBoidCount);

let lastTime = performance.now();
let smoothedFps = 60;
let frameCount = 0;

function animate(now) {
  const realDt = Math.min((now - lastTime) / 1000, 0.05);
  lastTime = now;

  smoothedFps += (1 / Math.max(realDt, 1e-3) - smoothedFps) * 0.05;

  const speedMultiplier = ui.speedMultiplier;
  renderer.flapTime += realDt * speedMultiplier * 9;

  // Sub-step simulation at high speeds to preserve stability
  const totalSimDt = realDt * speedMultiplier;
  const subSteps = Math.max(1, Math.ceil(totalSimDt / 0.02));

  if (speedMultiplier > 0) {
    for (let i = 0; i < subSteps; i++) {
      simulation.step(totalSimDt / subSteps);
    }
  } else if (!simulation.octree) {
    simulation.step(0);
  }

  // Gently auto-rotate camera when idle
  if (!renderer.camera.isDragging && speedMultiplier > 0) {
    renderer.camera.yaw += realDt * CAMERA_CONFIG.autoRotateSpeed;
  }

  renderer.render(simulation, ui.getRenderOptions());

  if (++frameCount % 15 === 0) {
    ui.updateStats(smoothedFps, simulation.boids.length);
  }

  requestAnimationFrame(animate);
}

requestAnimationFrame(animate);
