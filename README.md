# 3D Boids with Octree Spatial Partitioning

An interactive, dependency-free 3D flocking simulation built with vanilla JavaScript (ES Modules) and the HTML5 2D Canvas API. It implements Craig Reynolds' Boids algorithm accelerated by a dynamic 3D Octree, complete with real-time spatial grid visualization and performance telemetry.

![alt](./assets/gif/app.gif)

## Features

- **3D Flocking Physics:** Simulates emergent swarming behavior using **Alignment**, **Cohesion**, **Separation**, and soft boundary steering forces.
- **Octree Spatial Partitioning:** Dynamically rebuilds a 3D Octree every frame to reduce neighbor search complexity from $O(N^2)$ to $O(N \log N)$, displaying live neighbor-check comparisons against brute force.
- **Custom Software 3D Renderer:** Projects 3D coordinates onto an HTML5 2D `<canvas>` with perspective scaling, back-to-front depth sorting (Painter's algorithm), and an interactive orbit camera.
- **Customizable Visuals:**
  - **5 Boid Shapes:** `Line`, `Dot`, `Arrow`, `Cone` (shaded 3D pyramid), and animated flapping `Bird`.
  - **5 Color Modes:** `Heading`, `Speed`, `Depth`, `Rainbow`, and `Solid`.
  - **Themes:** Built-in `Ocean`, `Sunset`, `Neon`, and `Mono` presets plus live custom color pickers.
  - **Octree Overlay:** Toggleable wireframe rendering of active Octree leaf nodes.

## Getting Started

Because the project uses native ES Modules (`<script type="module">`), it must be served over HTTP rather than opened directly via `file://`.

1. **Clone the repository:**
   ```bash
   git clone https://github.com/your-username/3d-boids-octree.git
   cd 3d-boids-octree
   ```

2. **Start a local static server:**
   Using Python:
   ```bash
   python3 -m http.server 8080
   ```
   Or using Node.js (`npx`):
   ```bash
   npx serve .
   ```

3. **Open in your browser:**
   Navigate to `http://localhost:8080`.

## Controls

| Control | Action |
| :--- | :--- |
| **Drag (Mouse / Touch)** | Orbit camera (yaw and pitch) around the simulation cube |
| **Scroll Wheel** | Zoom in and out |
| **Speed Slider** | Adjust simulation time scale (`0.00×` pause to `3.00×` fast-forward) |
| **Boids Slider** | Dynamically scale population between `50` and `1,500` boids |
| **Show Octree** | Toggle wireframe visualization of occupied spatial partitions |
| **Shape / Color By / Preset** | Customize boid geometry, dynamic hue mapping, and color palette |

## Project Architecture

```text
├── index.html          # Viewport layout and floating control panel
├── styles.css          # Responsive glassmorphism UI and CSS variables
└── js/
    ├── main.js         # Entry point, delta-time sub-stepping, and animation loop
    ├── config.js       # Tunable simulation, octree, camera, and preset constants
    ├── octree.js       # 3D Octree data structure and sphere-AABB intersection queries
    ├── simulation.js   # Flocking rules, force integration, and boundary constraints
    ├── camera.js       # Orbit camera state, pointer capture, and 3D perspective projection
    ├── shapes.js       # Local orthonormal basis math and 2D shape drawing routines
    ├── renderer.js     # Scene orchestration, depth sorting, and wireframe rendering
    ├── ui.js           # DOM event listeners and live FPS / octree efficiency metrics
    └── color.js        # Hex-to-HSL and Hex-to-RGBA conversion utilities
```

## How the Octree Optimization Works

In a naive flocking simulation, every boid checks its distance against every other boid ($N^2$ checks per step). At 1,500 boids, that requires **2,250,000** checks per sub-step.

1. **Insertion:** At the start of each simulation step, all boids are inserted into a root `Octree` node spanning the `200 × 200 × 200` world cube. When a leaf exceeds `8` boids (up to a max depth of `6`), it subdivides into 8 child octants.
2. **Sphere Query:** Each boid queries the tree using its perception radius. Branches whose axis-aligned bounding boxes (AABBs) do not intersect the perception sphere are pruned immediately.
3. **Telemetry:** The stats bar at the bottom of the control panel reports the exact number of candidate checks performed by the Octree versus the theoretical $N^2$ brute-force cost.

## License

MIT
