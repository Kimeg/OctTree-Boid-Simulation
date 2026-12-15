import { OCTREE_CONFIG } from './config.js';

export class Octree {
  static neighborChecks = 0;

  constructor(centerX, centerY, centerZ, halfSize, depth = 0) {
    this.centerX = centerX;
    this.centerY = centerY;
    this.centerZ = centerZ;
    this.halfSize = halfSize;
    this.depth = depth;

    this.items = [];
    this.children = null;
  }

  insert(boid) {
    if (this.children) {
      this.children[this.getOctantIndex(boid)].insert(boid);
      return;
    }

    this.items.push(boid);

    if (this.items.length > OCTREE_CONFIG.capacity && this.depth < OCTREE_CONFIG.maxDepth) {
      this.subdivide();
    }
  }

  getOctantIndex(boid) {
    return (
      (boid.x > this.centerX ? 1 : 0) |
      (boid.y > this.centerY ? 2 : 0) |
      (boid.z > this.centerZ ? 4 : 0)
    );
  }

  subdivide() {
    const quarterSize = this.halfSize / 2;
    this.children = [];

    for (let i = 0; i < 8; i++) {
      const offsetX = i & 1 ? quarterSize : -quarterSize;
      const offsetY = i & 2 ? quarterSize : -quarterSize;
      const offsetZ = i & 4 ? quarterSize : -quarterSize;

      this.children.push(
        new Octree(
          this.centerX + offsetX,
          this.centerY + offsetY,
          this.centerZ + offsetZ,
          quarterSize,
          this.depth + 1
        )
      );
    }

    for (const boid of this.items) {
      this.children[this.getOctantIndex(boid)].insert(boid);
    }

    this.items = [];
  }

  intersectsSphere(x, y, z, radius) {
    const dx = Math.max(Math.abs(x - this.centerX) - this.halfSize, 0);
    const dy = Math.max(Math.abs(y - this.centerY) - this.halfSize, 0);
    const dz = Math.max(Math.abs(z - this.centerZ) - this.halfSize, 0);
    return dx * dx + dy * dy + dz * dz <= radius * radius;
  }

  querySphere(x, y, z, radius, results) {
    if (!this.intersectsSphere(x, y, z, radius)) {
      return;
    }

    if (this.children) {
      for (const child of this.children) {
        child.querySphere(x, y, z, radius, results);
      }
      return;
    }

    for (const boid of this.items) {
      Octree.neighborChecks++;
      results.push(boid);
    }
  }

  forEachLeaf(callback) {
    if (this.children) {
      for (const child of this.children) {
        child.forEachLeaf(callback);
      }
    } else if (this.items.length > 0) {
      callback(this);
    }
  }
}
