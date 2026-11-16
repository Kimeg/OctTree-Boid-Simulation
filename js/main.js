import { Octree } from './octree.js';
import { BoidSimulation } from './simulation.js';
import { BoidRenderer } from './renderer.js';
import { COLOR_PRESETS } from './utils.js';

// DOM References
const canvas = document.getElementById('simulationCanvas');
const speedSlider = document.getElementById('speedSlider');
const speedValue = document.getElementById('speedValue');
const countSlider = document.getElementById('countSlider');
const countValue = document.getElementById('countValue');
const showOctreeCheckbox = document.getElementById('showOctreeCheckbox');
const shapeSelect = document.getElementById('shapeSelect');
const colorModeSelect = document.getElementById('colorModeSelect');
const presetSelect = document.getElementById('presetSelect');
const boidColorInput = document.getElementById('boidColorInput');
const bgColorInput = document.getElementById('bgColorInput');
const treeColorInput = document.getElementById('treeColorInput');
const statsDisplay = document.getElementById('stats');

// Core Instances
const simulation = new BoidSimulation();
const renderer = new BoidRenderer(canvas);

function applyBackgroundColor() {
  document.documentElement.style.setProperty('--bg', bgColorInput.value);
}

// UI Event Listeners
speedSlider.addEventListener('input', () => {
  speedValue.textContent = `${Number(speedSlider.value).toFixed(2)}×`;
});

countSlider.addEventListener('input', () => {
  const count = Number(countSlider.value);
  countValue.textContent = count;
  simulation.setBoidCount(count);
});

presetSelect.addEventListener('change', () => {
  const preset = COLOR_PRESETS[presetSelect.value];
  if (!preset) return;

  boidColorInput.value = preset.boid;
  bgColorInput.value = preset.bg;
  treeColorInput.value = preset.tree;
  applyBackgroundColor();
});

[boidColorInput, bgColorInput, treeColorInput].forEach((input) => {
  input.addEventListener('input', () => {
    presetSelect.value = 'custom';
    applyBackgroundColor();
  });
});

// Initialize initial boid population
simulation.setBoidCount(Number(countSlider.value));

// Main Animation Loop
let lastTime = performance.now();
let smoothedFps = 60;
let frameCount = 0;

function animate(now) {
  const realDt = Math.min((now - lastTime) / 1000, 0.05);
  lastTime = now;

  smoothedFps += (1 / Math.max(realDt, 1e-3) - smoothedFps) * 0.05;

  const speedMultiplier = Number(speedSlider.value);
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
  if (!renderer.isDragging && speedMultiplier > 0) {
    renderer.yaw += realDt * 0.08;
  }

  renderer.render(simulation, {
    showOctree: showOctreeCheckbox.checked,
    shape: shapeSelect.value,
    colorMode: colorModeSelect.value,
    boidColor: boidColorInput.value,
    treeColor: treeColorInput.value,
  });

  if (++frameCount % 15 === 0) {
    const count = simulation.boids.length;
    const bruteForceChecks = count * count;
    statsDisplay.textContent = `${smoothedFps.toFixed(0)} fps · ${Octree.neighborChecks.toLocaleString()} neighbor checks vs ${bruteForceChecks.toLocaleString()} brute force`;
  }

  requestAnimationFrame(animate);
}

requestAnimationFrame(animate);
