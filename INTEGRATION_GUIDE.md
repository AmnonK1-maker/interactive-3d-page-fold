# Integration Guide: Using SimpleStickerPeel in Another App

This guide explains how to integrate the simplified sticker peel effect into another React application.

## Available Components

This project offers three integration options:

1. **SimpleStickerPeel** - Minimal static image component
2. **AnimatedStickerPeel** - Video support with wind animation
3. **SequenceRenderer** - PNG sequence processor (batch rendering)

## Files You Need to Copy

### For SimpleStickerPeel (Static Images)
Copy these **2 files** to your new project:

```
your-new-app/
├── components/
│   ├── SimpleStickerPeel.tsx     ← Main simplified component
│   └── FoldableMesh.tsx           ← 3D mesh logic (required dependency)
```

### For AnimatedStickerPeel (Video + Wind)
Copy these **5 files**:

```
your-new-app/
├── components/
│   ├── AnimatedStickerPeel.tsx   ← Animated component
│   ├── FoldableMesh.tsx           ← 3D mesh logic
│   ├── VideoFoldableMesh.tsx      ← Video texture support
│   └── hooks/
│       └── useVideoTexture.ts     ← Video texture hook
└── utils/
    └── noise.ts                   ← Wind animation
```

### For SequenceRenderer (PNG Sequences)
Copy these **7 files**:

```
your-new-app/
├── components/
│   ├── SequenceRenderer.tsx       ← Sequence processor
│   └── FoldableMesh.tsx           ← 3D mesh logic
└── utils/
    ├── noise.ts                   ← Wind animation
    └── sequenceProcessor.ts       ← Sequence utilities
```

**Important:** All components depend on `FoldableMesh.tsx`.

## Dependencies Required

### For SimpleStickerPeel:

```bash
npm install three @react-three/fiber @react-three/drei @react-three/postprocessing
```

### For AnimatedStickerPeel or SequenceRenderer (add to above):

```bash
npm install jszip
```

Or if using yarn:

```bash
yarn add three @react-three/fiber @react-three/drei @react-three/postprocessing jszip
```

## Basic Usage

### 1. Import the Component

```tsx
import { SimpleStickerPeel } from './components/SimpleStickerPeel';
```

### 2. Minimal Example

```tsx
function MyApp() {
  return (
    <div style={{ width: '100vw', height: '100vh' }}>
      <SimpleStickerPeel 
        textureUrl="/path/to/your/image.png"
      />
    </div>
  );
}
```

### 3. With Custom Settings

```tsx
function MyApp() {
  return (
    <div style={{ width: '100vw', height: '100vh' }}>
      <SimpleStickerPeel 
        textureUrl="/path/to/your/image.png"
        peelPosition={0.5}
        peelRadius={0.4}
        peelDirection={-45}
        backgroundColor="#1a202c"
        backColor="#ffffff"
        useSolidFill={true}
        shadowDarkness={0.6}
        highlight={0.8}
      />
    </div>
  );
}
```

## Props API

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `textureUrl` | `string` | **required** | Path or URL to the sticker image/texture |
| `peelPosition` | `number` | `0.68` | Distance of peel from center (0-2) |
| `peelRadius` | `number` | `0.37` | Width/radius of the fold (0.1-1) |
| `peelDirection` | `number` | `-48` | Direction of peel in degrees (-180 to 180) |
| `backgroundColor` | `string` | `"#1a202c"` | Background color of the scene |
| `backColor` | `string` | `"#ffffff"` | Color for the back side of the sticker |
| `useSolidFill` | `boolean` | `true` | If true, uses solid color for back; if false, uses tinted texture |
| `shadowDarkness` | `number` | `0.57` | Shadow intensity (0-1, where 1 is darkest) |
| `highlight` | `number` | `0.78` | Highlight/shine intensity on the fold (0-1) |
| `enableShadows` | `boolean` | `true` | Enable/disable shadow rendering |
| `width` | `string \| number` | `"100%"` | Width of the canvas container |
| `height` | `string \| number` | `"100%"` | Height of the canvas container |

**Note:** The peel angle is locked to 180° for consistency. The camera is positioned in a top-down view at `[0, 8, 0]`.

## Example: Interactive Controls

```tsx
import React, { useState } from 'react';
import { SimpleStickerPeel } from './components/SimpleStickerPeel';

function App() {
  const [peelPosition, setPeelPosition] = useState(0.68);
  const [peelDirection, setPeelDirection] = useState(-48);
  const [bgColor, setBgColor] = useState('#1a202c');
  const [backColor, setBackColor] = useState('#ffffff');

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh' }}>
      {/* Controls */}
      <div style={{ padding: '20px', backgroundColor: '#333', color: 'white' }}>
        <label>
          Peel Position: {peelPosition.toFixed(2)}
          <input
            type="range"
            min="0"
            max="2"
            step="0.01"
            value={peelPosition}
            onChange={(e) => setPeelPosition(parseFloat(e.target.value))}
            style={{ marginLeft: '10px' }}
          />
        </label>
        
        <label style={{ marginLeft: '20px' }}>
          Peel Direction: {peelDirection}°
          <input
            type="range"
            min="-180"
            max="180"
            value={peelDirection}
            onChange={(e) => setPeelDirection(parseInt(e.target.value))}
            style={{ marginLeft: '10px' }}
          />
        </label>
        
        <label style={{ marginLeft: '20px' }}>
          Background:
          <input
            type="color"
            value={bgColor}
            onChange={(e) => setBgColor(e.target.value)}
            style={{ marginLeft: '10px' }}
          />
        </label>

        <label style={{ marginLeft: '20px' }}>
          Back Color:
          <input
            type="color"
            value={backColor}
            onChange={(e) => setBackColor(e.target.value)}
            style={{ marginLeft: '10px' }}
          />
        </label>
      </div>

      {/* 3D Sticker */}
      <div style={{ flex: 1 }}>
        <SimpleStickerPeel
          textureUrl="/your-sticker.png"
          peelPosition={peelPosition}
          peelDirection={peelDirection}
          backgroundColor={bgColor}
          backColor={backColor}
        />
      </div>
    </div>
  );
}
```

## What's Simplified vs Full Version?

### ✅ Kept (Controllable)
- Peel position (distance from center)
- Peel radius (fold width)
- Peel direction (rotation angle)
- Shadow darkness
- Highlight intensity
- Background color
- Back side color/fill options
- High-quality shadows and lighting
- Transparent PNG support with correct alpha handling

### ❌ Removed/Locked (Simplified)
- **Peel angle**: Locked to 180° for consistency
- **Camera rotation**: Fixed top-down view at `[0, 8, 0]` (no orbit controls)
- **Camera position**: Cannot be changed
- Grid floor
- Light position controls (fixed optimal position)
- Light angle controls
- Wireframe mode
- All advanced lighting controls (intensity, spread, count)
- SMAA quality selector
- Shadow blur/quality controls

### 🔧 Fixed Settings
All these are set to optimal defaults based on your preferences:

```typescript
{
  peelAngle: 180,                // Locked for consistency
  cameraPosition: [0, 8, 0],     // Top-down view
  lightType: 'point',            // 13 point lights in a circle
  lightPosition: [3.5, 16, 11.5],
  lightCount: 13,
  lightSpread: 0.5,
  lightIntensity: 2.0,
  ambientIntensity: 0.4,
  shadowQuality: 2048,
  shadowBias: -0.003,
  shadowBlurRadius: 4,
  backAlphaTest: 0.18,
  // ... and more
}
```

## Performance Considerations

- The component uses **WebGL** for rendering
- Shadows can be disabled with `enableShadows={false}` for better performance
- The fixed light count (13) provides good quality but can be adjusted in `SimpleStickerPeel.tsx` if needed

## Customization

To customize the fixed settings, edit `SimpleStickerPeel.tsx`:

```tsx
const FIXED_SETTINGS = {
  lightCount: 13,        // Change number of lights
  shadowDarkness: 0.57,  // Adjust shadow intensity
  // ... other settings
};
```

## TypeScript Support

The component is fully typed. Your IDE will provide autocomplete and type checking for all props.

## Troubleshooting

### Issue: Component doesn't render
- Ensure all dependencies are installed
- Check that `FoldableMesh.tsx` is in the correct location
- Verify the texture URL is accessible

### Issue: Shadows not appearing
- Set `enableShadows={true}` (default)
- Ensure your image has proper alpha transparency

### Issue: Image appears black/wrong colors
- Check that your image URL is correct
- Ensure the image is accessible (CORS for external URLs)
- Try with a local image first

## Need More Control?

If you need more customization, you can:
1. Modify `SimpleStickerPeel.tsx` to expose more props
2. Use the full version from `App.tsx` with all controls
3. Extend the component with additional props as needed

## Advanced Usage

### Video Support with Wind Animation

```tsx
import React, { useState, useEffect } from 'react';
import { AnimatedStickerPeel } from './components/AnimatedStickerPeel';

function VideoApp() {
  const [videoElement, setVideoElement] = useState<HTMLVideoElement>();
  
  useEffect(() => {
    const video = document.createElement('video');
    video.src = '/your-video.mp4';
    video.loop = true;
    video.muted = true;
    video.autoplay = true;
    video.playsInline = true;
    
    video.addEventListener('loadeddata', () => {
      video.play();
      setVideoElement(video);
    });
  }, []);

  return (
    <div style={{ width: '100vw', height: '100vh' }}>
      <AnimatedStickerPeel 
        textureUrl="/your-video.mp4"
        isVideo={true}
        videoElement={videoElement}
        enableWind={true}
        windSpeed={1.5}
        windAmplitude={0.8}
        loopDuration={10}
      />
    </div>
  );
}
```

### PNG Sequence Processing

For rendering PNG sequences with perfect alpha preservation:

```tsx
import { SequenceRenderer } from './components/SequenceRenderer';

function SequenceApp() {
  return (
    <div style={{ width: '100vw', height: '100vh' }}>
      <SequenceRenderer
        peelPosition={0.68}
        peelRadius={0.37}
        peelDirection={-48}
        backgroundColor="#1a202c"
        backColor="#ffffff"
        useSolidFill={true}
        shadowDarkness={0.57}
        highlight={0.78}
        enableWind={true}
        windSpeed={1.0}
        windAmplitude={0.5}
      />
    </div>
  );
}
```

**Features:**
- Upload multiple PNG files (with alpha channel)
- Preview at adjustable FPS (1-60)
- Render each frame individually with 3D peel effect and **transparent background**
- Export options:
  - **PNG Sequence (ZIP)**: Perfect alpha preservation
  - **WebM Video**: Automatic video creation with alpha using FFmpeg WebAssembly
- Optional wind animation applied to entire sequence
- All processing runs in the browser - no external tools needed

**Alpha Channel Export:**
- ✅ **Transparent background** - Output has no background color
- ✅ **Perfect alpha preservation** in PNG format
- ✅ **WebM with alpha** - Automatic video creation (VP9 codec)
- ✅ Ready for compositing in any video editor or game engine
- ✅ No post-processing needed to remove backgrounds
- ✅ No software installation - FFmpeg runs via WebAssembly

**Why use the sequence renderer?**
- ✅ Each frame rendered at full quality with alpha channel
- ✅ Can apply animated wind effects
- ✅ PNG frames work in any compositing workflow
- ✅ Automatic video creation with proper timing and alpha
- ✅ No background removal needed - exports with transparency
- ✅ Everything runs in the browser - no command-line tools needed

**How it works:**
1. Upload PNG sequence with alpha channel
2. Adjust settings (FPS, wind animation, peel parameters)
3. Click "Render PNG Sequence" - processes each frame
4. Options after rendering:
   - **Download ZIP**: Get all frames as individual PNGs
   - **Create WebM Video**: Automatically encode to video with alpha (FFmpeg WebAssembly runs in browser)

**Video Creation:**
The "Create WebM Video" button uses FFmpeg WebAssembly to encode your rendered frames directly in the browser. No need to install ffmpeg or run command-line tools! The video will have:
- Proper frame rate (matching your FPS setting)
- Alpha channel support (VP9 codec)
- Correct timing (no duplicate or missing frames)
- Transparent background preserved

## License

Same as the parent project.

