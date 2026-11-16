/**
 * 3D spatial partitioning tree used to accelerate nearest-neighbor queries.
 */
export class Octree {
  static CAPACITY = 8;
  static MAX_DEPTH = 6;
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

  /**
   * Inserts a boid into the octree, subdividing the node if capacity is exceeded.
   */
  insert(boid) {
    if (this.children) {
      const octant = this.getOctantIndex(boid);
      this.children[octant].insert(boid);
      return;
    }

    this.items.push(boid);

    if (this.items.length > Octree.CAPACITY && this.depth < Octree.MAX_DEPTH) {
      this.subdivide();
    }
  }

  /**
   * Returns a bitmask index (0-7) indicating which child octant contains the boid.
   */
  getOctantIndex(boid) {
    return (
      (boid.x > this.centerX ? 1 : 0) |
      (boid.y > this.centerY ? 2 : 0) |
      (boid.z > this.centerZ ? 4 : 0)
    );
  }

  /**
   * Splits this leaf node into 8 child octants and redistributes existing items.
   */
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
      const octant = this.getOctantIndex(boid);
      this.children[octant].insert(boid);
    }

    this.items = [];
  }

  /**
   * Tests whether a sphere overlaps this node's axis-aligned bounding box (AABB).
   */
  intersectsSphere(x, y, z, radius) {
    const dx = Math.max(Math.abs(x - this.centerX) - this.halfSize, 0);
    const dy = Math.max(Math.abs(y - this.centerY) - this.halfSize, 0);
    const dz = Math.max(Math.abs(z - this.centerZ) - this.halfSize, 0);
    return dx * dx + dy * dy + dz * dz <= radius * radius;
  }

  /**
   * Appends all boids within the query sphere into the `results` array.
   */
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

  /**
   * Invokes a callback for every non-empty leaf node (used for wireframe rendering).
   */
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
