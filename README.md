<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />
</div>

# Interactive 3D Page Fold / Sticker Peel Effect

A beautiful interactive 3D sticker peel effect built with React Three Fiber. Upload images or videos and use the intuitive controls to create realistic page fold and peel animations with optional wind effects.

## Features

- 🎨 Upload custom images/textures
- 🎥 **Video texture support** (MP4, WebM)
- 🖼️ **PNG sequence renderer** - Process image sequences frame-by-frame with alpha preservation
- 💨 **Wind animation** with seamless looping
- 🔄 Real-time 3D mesh deformation
- 🎮 Interactive controls for peel angle, position, radius, and direction
- 👁️ Adjustable opacity and wireframe visualization
- 🌐 Smooth rotation and zoom with OrbitControls
- ✨ Front and back side rendering with different materials
- 🎯 Simplified component for easy integration into other apps
- 📦 Export as PNG sequence (ZIP) or WebM video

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

3. Open your browser to one of these URLs:
   - **Main App** (full controls): [http://localhost:3000](http://localhost:3000)
   - **Simple Demo** (minimal controls): [http://localhost:3000/simple.html](http://localhost:3000/simple.html)
   - **Animated Demo** (video + wind): [http://localhost:3000/animated.html](http://localhost:3000/animated.html)
   - **Sequence Renderer** (PNG sequences): [http://localhost:3000/sequence.html](http://localhost:3000/sequence.html)

## Controls

### Main App & Animated Demo
- **Peel Angle**: Controls the angle of the fold (0-360°) *(locked to 180° in Simple/Animated demos)*
- **Peel Position**: Moves the fold line along the surface
- **Peel Radius**: Adjusts the width/curvature of the fold
- **Peel Direction**: Rotates the direction of the fold line
- **Shadow Darkness**: Controls shadow intensity
- **Highlight**: Adjusts the shine on the fold
- **Opacity**: Controls transparency of the sticker *(Main App only)*
- **Wireframe**: Toggle to see the mesh structure *(Main App only)*
- **Upload Texture**: Load your own images or videos

### Wind Animation (Animated Demo)
- **Enable Wind**: Toggle animated wind effect
- **Wind Speed**: How fast the wind moves (0.1-5)
- **Wind Amplitude**: Strength of the wind effect (0-2)
- **Loop Duration**: Length of seamless animation loop (2-30s)

The wind effect uses Perlin noise for natural, organic movement and includes fade in/out envelopes for seamless looping.

### PNG Sequence Renderer
- **Upload Sequence**: Select multiple PNG files (with alpha channel)
- **Preview**: Play through the sequence at adjustable FPS
- **Render**: Process each frame with the 3D peel effect
- **Export Options**:
  - **PNG Sequence (ZIP)**: Download all frames with transparent background
  - **WebM Video**: Automatically create video with alpha using FFmpeg WebAssembly

**Alpha Channel Support:**
- ✅ **Transparent background** - No background color in exported files
- ✅ **Perfect alpha preservation** in PNG export (no compression artifacts)
- ✅ **WebM with alpha** - Automatic video creation (VP9 codec)
- ✅ **Checkered pattern** in preview shows transparent areas
- ✅ Ready for compositing in video editors or game engines
- ✅ No external tools needed - FFmpeg runs in browser

**Why process frame-by-frame?**
- ✅ Each frame rendered at full quality with alpha
- ✅ Can apply wind animation to the entire sequence
- ✅ No pre-conversion needed - upload PNGs directly
- ✅ Perfect alpha preservation in every frame
- ✅ Automatic video creation with proper timing and alpha
- ✅ No software installation - everything runs in the browser

## Technologies

- React 19
- Three.js
- React Three Fiber
- React Three Drei
- FFmpeg WebAssembly (for video encoding)
- JSZip (for PNG sequence export)
- Vite
- TypeScript
- Tailwind CSS

## Integration

Want to use this in your own app? Check out `INTEGRATION_GUIDE.md` for instructions on integrating the simplified component (`SimpleStickerPeel`) or the animated version (`AnimatedStickerPeel`) into your React project.

### Quick Integration Example

```tsx
import { SimpleStickerPeel } from './components/SimpleStickerPeel';

function MyApp() {
  return (
    <div style={{ width: '100vw', height: '100vh' }}>
      <SimpleStickerPeel textureUrl="/your-image.png" />
    </div>
  );
}
```

### With Wind Animation

```tsx
import { AnimatedStickerPeel } from './components/AnimatedStickerPeel';

function MyApp() {
  return (
    <div style={{ width: '100vw', height: '100vh' }}>
      <AnimatedStickerPeel 
        textureUrl="/your-video.mp4"
        isVideo={true}
        enableWind={true}
        windSpeed={1.5}
        windAmplitude={0.8}
      />
    </div>
  );
}
```
