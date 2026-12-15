export const SIMULATION_CONFIG = {
  worldHalfSize: 100,
  minSpeed: 30,
  maxSpeed: 65,
  initialSpeed: 45,
  perceptionRadius: 28,
  separationRadius: 10,
  wallMargin: 20,
  weights: {
    alignment: 1.5,
    cohesion: 0.8,
    separation: 900,
    wallRepulsion: 8,
  },
};

export const OCTREE_CONFIG = {
  capacity: 8,
  maxDepth: 6,
};

export const CAMERA_CONFIG = {
  distance: 420,
  initialYaw: 0.6,
  initialPitch: 0.35,
  initialZoom: 1,
  minZoom: 0.4,
  maxZoom: 2.5,
  maxPitch: 1.4,
  autoRotateSpeed: 0.08,
};

export const COLOR_PRESETS = {
  ocean:  { boid: '#3fb8ff', bg: '#0b1020', tree: '#5ec8ff' },
  sunset: { boid: '#ff7a45', bg: '#1a0f1f', tree: '#ffb36b' },
  neon:   { boid: '#39ff88', bg: '#05050a', tree: '#ff3df2' },
  mono:   { boid: '#cfd8ff', bg: '#000000', tree: '#666666' },
};
