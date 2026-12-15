import { COLOR_PRESETS } from './config.js';
import { Octree } from './octree.js';

export class UIController {
  constructor(simulation) {
    this.simulation = simulation;

    this.elements = {
      speedSlider: document.getElementById('speedSlider'),
      speedValue: document.getElementById('speedValue'),
      countSlider: document.getElementById('countSlider'),
      countValue: document.getElementById('countValue'),
      showOctreeCheckbox: document.getElementById('showOctreeCheckbox'),
      shapeSelect: document.getElementById('shapeSelect'),
      colorModeSelect: document.getElementById('colorModeSelect'),
      presetSelect: document.getElementById('presetSelect'),
      boidColorInput: document.getElementById('boidColorInput'),
      bgColorInput: document.getElementById('bgColorInput'),
      treeColorInput: document.getElementById('treeColorInput'),
      statsDisplay: document.getElementById('stats'),
    };

    this.bindEvents();
  }

  bindEvents() {
    const {
      speedSlider,
      speedValue,
      countSlider,
      countValue,
      presetSelect,
      boidColorInput,
      bgColorInput,
      treeColorInput,
    } = this.elements;

    speedSlider.addEventListener('input', () => {
      speedValue.textContent = `${Number(speedSlider.value).toFixed(2)}×`;
    });

    countSlider.addEventListener('input', () => {
      const count = Number(countSlider.value);
      countValue.textContent = count;
      this.simulation.setBoidCount(count);
    });

    presetSelect.addEventListener('change', () => {
      const preset = COLOR_PRESETS[presetSelect.value];
      if (!preset) return;

      boidColorInput.value = preset.boid;
      bgColorInput.value = preset.bg;
      treeColorInput.value = preset.tree;
      this.applyBackgroundColor();
    });

    [boidColorInput, bgColorInput, treeColorInput].forEach((input) => {
      input.addEventListener('input', () => {
        presetSelect.value = 'custom';
        this.applyBackgroundColor();
      });
    });
  }

  applyBackgroundColor() {
    document.documentElement.style.setProperty('--bg', this.elements.bgColorInput.value);
  }

  get initialBoidCount() {
    return Number(this.elements.countSlider.value);
  }

  get speedMultiplier() {
    return Number(this.elements.speedSlider.value);
  }

  getRenderOptions() {
    return {
      showOctree: this.elements.showOctreeCheckbox.checked,
      shape: this.elements.shapeSelect.value,
      colorMode: this.elements.colorModeSelect.value,
      boidColor: this.elements.boidColorInput.value,
      treeColor: this.elements.treeColorInput.value,
    };
  }

  updateStats(fps, boidCount) {
    const bruteForceChecks = boidCount * boidCount;
    this.elements.statsDisplay.textContent =
      `${fps.toFixed(0)} fps · ${Octree.neighborChecks.toLocaleString()} neighbor checks vs ${bruteForceChecks.toLocaleString()} brute force`;
  }
}
