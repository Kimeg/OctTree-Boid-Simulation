import { Octree } from './octree.js';
import { SIMULATION_CONFIG } from './config.js';

export class BoidSimulation {
  constructor() {
    this.boids = [];
    this.octree = null;
    this.nearbyBuffer = [];
  }

  setBoidCount(targetCount) {
    const { worldHalfSize, initialSpeed } = SIMULATION_CONFIG;

    while (this.boids.length < targetCount) {
      const azimuth = Math.random() * Math.PI * 2;
      const elevation = Math.random() * 2 - 1;
      const planarScale = Math.sqrt(1 - elevation * elevation);

      this.boids.push({
        x: (Math.random() - 0.5) * worldHalfSize,
        y: (Math.random() - 0.5) * worldHalfSize,
        z: (Math.random() - 0.5) * worldHalfSize,
        vx: planarScale * Math.cos(azimuth) * initialSpeed,
        vy: elevation * initialSpeed,
        vz: planarScale * Math.sin(azimuth) * initialSpeed,
        wingPhase: Math.random() * Math.PI * 2,
      });
    }

    this.boids.length = targetCount;
  }

  step(dt) {
    const {
      worldHalfSize,
      minSpeed,
      maxSpeed,
      perceptionRadius,
      separationRadius,
      wallMargin,
      weights,
    } = SIMULATION_CONFIG;

    this.octree = new Octree(0, 0, 0, worldHalfSize);
    for (const boid of this.boids) {
      this.octree.insert(boid);
    }

    Octree.neighborChecks = 0;

    const perceptionSq = perceptionRadius * perceptionRadius;
    const separationSq = separationRadius * separationRadius;
    const boundaryThreshold = worldHalfSize - wallMargin;

    for (const boid of this.boids) {
      this.nearbyBuffer.length = 0;
      this.octree.querySphere(boid.x, boid.y, boid.z, perceptionRadius, this.nearbyBuffer);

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

        forceX += (avgVx - boid.vx) * weights.alignment + (avgX - boid.x) * weights.cohesion;
        forceY += (avgVy - boid.vy) * weights.alignment + (avgY - boid.y) * weights.cohesion;
        forceZ += (avgVz - boid.vz) * weights.alignment + (avgZ - boid.z) * weights.cohesion;
      }

      forceX += separateX * weights.separation;
      forceY += separateY * weights.separation;
      forceZ += separateZ * weights.separation;

      // Soft boundary steering
      if (boid.x > boundaryThreshold) forceX -= (boid.x - boundaryThreshold) * weights.wallRepulsion;
      else if (boid.x < -boundaryThreshold) forceX -= (boid.x + boundaryThreshold) * weights.wallRepulsion;

      if (boid.y > boundaryThreshold) forceY -= (boid.y - boundaryThreshold) * weights.wallRepulsion;
      else if (boid.y < -boundaryThreshold) forceY -= (boid.y + boundaryThreshold) * weights.wallRepulsion;

      if (boid.z > boundaryThreshold) forceZ -= (boid.z - boundaryThreshold) * weights.wallRepulsion;
      else if (boid.z < -boundaryThreshold) forceZ -= (boid.z + boundaryThreshold) * weights.wallRepulsion;

      // Integrate velocity and clamp speed
      boid.vx += forceX * dt;
      boid.vy += forceY * dt;
      boid.vz += forceZ * dt;

      const speed = Math.hypot(boid.vx, boid.vy, boid.vz) || 1;
      const clampedScale = Math.min(maxSpeed, Math.max(minSpeed, speed)) / speed;

      boid.vx *= clampedScale;
      boid.vy *= clampedScale;
      boid.vz *= clampedScale;
    }

    // Integrate positions within hard world bounds
    for (const boid of this.boids) {
      boid.x = Math.max(-worldHalfSize, Math.min(worldHalfSize, boid.x + boid.vx * dt));
      boid.y = Math.max(-worldHalfSize, Math.min(worldHalfSize, boid.y + boid.vy * dt));
      boid.z = Math.max(-worldHalfSize, Math.min(worldHalfSize, boid.z + boid.vz * dt));
    }
  }
}
