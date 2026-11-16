import { Octree } from './octree.js';

export const WORLD_HALF_SIZE = 100;
export const MIN_SPEED = 30;
export const MAX_SPEED = 65;

const PERCEPTION_RADIUS = 28;
const SEPARATION_RADIUS = 10;
const WALL_MARGIN = 20;

const ALIGNMENT_WEIGHT = 1.5;
const COHESION_WEIGHT = 0.8;
const SEPARATION_WEIGHT = 900;
const WALL_REPULSION_WEIGHT = 8;

export class BoidSimulation {
  constructor() {
    this.boids = [];
    this.octree = null;
    this.nearbyBuffer = [];
  }

  /**
   * Adjusts the active boid population to match `targetCount`.
   */
  setBoidCount(targetCount) {
    while (this.boids.length < targetCount) {
      const azimuth = Math.random() * Math.PI * 2;
      const elevation = Math.random() * 2 - 1;
      const planarScale = Math.sqrt(1 - elevation * elevation);
      const initialSpeed = 45;

      this.boids.push({
        x: (Math.random() - 0.5) * WORLD_HALF_SIZE,
        y: (Math.random() - 0.5) * WORLD_HALF_SIZE,
        z: (Math.random() - 0.5) * WORLD_HALF_SIZE,
        vx: planarScale * Math.cos(azimuth) * initialSpeed,
        vy: elevation * initialSpeed,
        vz: planarScale * Math.sin(azimuth) * initialSpeed,
        wingPhase: Math.random() * Math.PI * 2,
      });
    }

    this.boids.length = targetCount;
  }

  /**
   * Rebuilds the octree and advances all boids by `dt` seconds.
   */
  step(dt) {
    this.octree = new Octree(0, 0, 0, WORLD_HALF_SIZE);
    for (const boid of this.boids) {
      this.octree.insert(boid);
    }

    Octree.neighborChecks = 0;

    const perceptionSq = PERCEPTION_RADIUS * PERCEPTION_RADIUS;
    const separationSq = SEPARATION_RADIUS * SEPARATION_RADIUS;
    const boundaryThreshold = WORLD_HALF_SIZE - WALL_MARGIN;

    for (const boid of this.boids) {
      this.nearbyBuffer.length = 0;
      this.octree.querySphere(boid.x, boid.y, boid.z, PERCEPTION_RADIUS, this.nearbyBuffer);

      let neighborCount = 0;
      let alignX = 0, alignY = 0, alignZ = 0;
      let centerX = 0, centerY = 0, centerZ = 0;
      let separateX = 0, separateY = 0, separateZ = 0;

      for (const other of this.nearbyBuffer) {
        if (other === boid) continue;

        const dx = boid.x - other.x;
        const dy = boid.y - other.y;
        const dz = boid.z - other.z;
        const distSq = dx * dx + dy * dy + dz * dz;

        if (distSq > perceptionSq) continue;

        neighborCount++;
        alignX += other.vx;
        alignY += other.vy;
        alignZ += other.vz;
        centerX += other.x;
        centerY += other.y;
        centerZ += other.z;

        if (distSq < separationSq && distSq > 1e-6) {
          separateX += dx / distSq;
          separateY += dy / distSq;
          separateZ += dz / distSq;
        }
      }

      let forceX = 0, forceY = 0, forceZ = 0;

      if (neighborCount > 0) {
        const avgVx = alignX / neighborCount;
        const avgVy = alignY / neighborCount;
        const avgVz = alignZ / neighborCount;

        const avgX = centerX / neighborCount;
        const avgY = centerY / neighborCount;
        const avgZ = centerZ / neighborCount;

        forceX += (avgVx - boid.vx) * ALIGNMENT_WEIGHT + (avgX - boid.x) * COHESION_WEIGHT;
        forceY += (avgVy - boid.vy) * ALIGNMENT_WEIGHT + (avgY - boid.y) * COHESION_WEIGHT;
        forceZ += (avgVz - boid.vz) * ALIGNMENT_WEIGHT + (avgZ - boid.z) * COHESION_WEIGHT;
      }

      forceX += separateX * SEPARATION_WEIGHT;
      forceY += separateY * SEPARATION_WEIGHT;
      forceZ += separateZ * SEPARATION_WEIGHT;

      // Soft boundary steering forces
      if (boid.x > boundaryThreshold) forceX -= (boid.x - boundaryThreshold) * WALL_REPULSION_WEIGHT;
      else if (boid.x < -boundaryThreshold) forceX -= (boid.x + boundaryThreshold) * WALL_REPULSION_WEIGHT;

      if (boid.y > boundaryThreshold) forceY -= (boid.y - boundaryThreshold) * WALL_REPULSION_WEIGHT;
      else if (boid.y < -boundaryThreshold) forceY -= (boid.y + boundaryThreshold) * WALL_REPULSION_WEIGHT;

      if (boid.z > boundaryThreshold) forceZ -= (boid.z - boundaryThreshold) * WALL_REPULSION_WEIGHT;
      else if (boid.z < -boundaryThreshold) forceZ -= (boid.z + boundaryThreshold) * WALL_REPULSION_WEIGHT;

      // Apply acceleration and clamp speed
      boid.vx += forceX * dt;
      boid.vy += forceY * dt;
      boid.vz += forceZ * dt;

      const speed = Math.hypot(boid.vx, boid.vy, boid.vz) || 1;
      const clampedScale = Math.min(MAX_SPEED, Math.max(MIN_SPEED, speed)) / speed;

      boid.vx *= clampedScale;
      boid.vy *= clampedScale;
      boid.vz *= clampedScale;
    }

    // Integrate positions and enforce hard bounding box limits
    for (const boid of this.boids) {
      boid.x = Math.max(-WORLD_HALF_SIZE, Math.min(WORLD_HALF_SIZE, boid.x + boid.vx * dt));
      boid.y = Math.max(-WORLD_HALF_SIZE, Math.min(WORLD_HALF_SIZE, boid.y + boid.vy * dt));
      boid.z = Math.max(-WORLD_HALF_SIZE, Math.min(WORLD_HALF_SIZE, boid.z + boid.vz * dt));
    }
  }
}
