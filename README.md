# 3D Boids with Octree Spatial Partitioning

An interactive 3D flocking simulation built with vanilla JavaScript and HTML5 Canvas. Uses an **Octree** data structure to accelerate nearest-neighbor queries from $O(N^2)$ down to $O(N \log N)$, complete with real-time wireframe octree visualization and performance metrics.

![alt text](app.png)

## Features

- **Classic Craig Reynolds Boids Rules**: Implements **Alignment**, **Cohesion**, and **Separation** in 3D space with soft boundary repulsion.
- **Octree Spatial Partitioning**: Dynamically subdivides the 3D volume each frame to minimize neighbor distance checks.
- **Live Performance Comparison**: Displays real-time FPS alongside actual octree neighbor checks versus brute-force $N^2$ checks.
- **Interactive 3D Camera**: Orbit around the flock by dragging and zoom smoothly with the scroll wheel (supports mouse and touch).
- **Customizable Visuals**:
  - **Boid Shapes**: Line, Dot, Arrow, 3D Shaded Cone, and Animated Flapping Bird.
  - **Color Modes**: Heading, Speed, Depth, Rainbow, and Solid.
  - **Color Themes**: Ocean, Sunset, Neon, Mono, or custom color pickers.

## Getting Started

Because the project uses native ES Modules (`<script type="module">`), it must be served over HTTP rather than opened directly via `file://`.

### Option 1: VS Code Live Server
1. Open the repository folder in VS Code.
2. Right-click `index.html` and select **Open with Live Server**.

### Option 2: Python Local Server
```bash
# Python 3
python -m http.server 8000
```
Then navigate to `http://localhost:8000` in your browser.

### Option 3: Node.js (`npx`)
```bash
npx serve .
```

## Project Structure

```text
├── index.html          # Main entry point and UI control overlay
├── styles.css          # Responsive dark-mode glassmorphic styling
├── README.md           # Project documentation
└── js/
    ├── main.js         # Animation loop, sub-stepping, and UI event bindings
    ├── octree.js       # 3D Octree insertion, subdivision, and sphere-AABB queries
    ├── simulation.js   # Flocking physics, steering forces, and velocity clamping
    ├── renderer.js     # Custom 3D perspective projection, camera orbit, and 2D Canvas drawing
    └── utils.js        # Color conversion helpers (Hex to HSL/RGBA) and theme presets
```

## How It Works

1. **Spatial Indexing (`octree.js`)**: At the start of every physics step, all boids are inserted into a root `Octree` node. Any node exceeding `CAPACITY` (8 boids) splits into 8 child octants up to `MAX_DEPTH` (6).
2. **Range Querying (`simulation.js`)**: Rather than checking every boid against every other boid, each boid performs a sphere-vs-AABB intersection query (`querySphere`) against the octree to retrieve only candidates within its perception radius.
3. **3D Projection (`renderer.js`)**: Without WebGL dependencies, 3D world coordinates are transformed by camera yaw and pitch matrices, perspective-projected onto the 2D canvas, and depth-sorted (Painter's algorithm) back-to-front.

## License

MIT
