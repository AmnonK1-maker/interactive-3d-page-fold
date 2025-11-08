<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />
</div>

# Interactive 3D Page Fold / Sticker Peel Effect

A beautiful interactive 3D sticker peel effect built with React Three Fiber. Upload an image and use the intuitive controls to create realistic page fold and peel animations.

## Features

- 🎨 Upload custom images/textures
- 🔄 Real-time 3D mesh deformation
- 🎮 Interactive controls for peel angle, position, radius, and direction
- 👁️ Adjustable opacity and wireframe visualization
- 🌐 Smooth rotation and zoom with OrbitControls
- ✨ Front and back side rendering with different materials

## Run Locally

**Prerequisites:** Node.js (v16 or higher)

1. Install dependencies:
   ```bash
   npm install
   ```

2. Run the development server:
   ```bash
   npm run dev
   ```

3. Open your browser to [http://localhost:3000](http://localhost:3000)

## Controls

- **Peel Angle**: Controls the angle of the fold (0-360°)
- **Peel Position**: Moves the fold line along the surface
- **Peel Radius**: Adjusts the width/curvature of the fold
- **Peel Direction**: Rotates the direction of the fold line
- **Opacity**: Controls transparency of the sticker
- **Wireframe**: Toggle to see the mesh structure
- **Upload Texture**: Load your own images

## Technologies

- React 19
- Three.js
- React Three Fiber
- React Three Drei
- Vite
- TypeScript
- Tailwind CSS
