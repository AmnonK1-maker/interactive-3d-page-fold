# Integration Guide: Using SimpleStickerPeel in Another App

This guide explains how to integrate the simplified sticker peel effect into another React application.

## Files You Need to Copy

Copy these files to your new project:

```
your-new-app/
├── components/
│   ├── SimpleStickerPeel.tsx     ← Main simplified component
│   └── FoldableMesh.tsx           ← 3D mesh logic (required dependency)
```

## Dependencies Required

Add these to your `package.json`:

```bash
npm install three @react-three/fiber @react-three/drei @react-three/postprocessing
```

Or if using yarn:

```bash
yarn add three @react-three/fiber @react-three/drei @react-three/postprocessing
```

## Basic Usage

### 1. Import the Component

```tsx
import { SimpleStickerPeel } from './components/SimpleStickerPeel';
```

### 2. Use in Your App

```tsx
function MyApp() {
  return (
    <SimpleStickerPeel 
      textureUrl="/path/to/your/image.png"
      peelAngle={180}
      backgroundColor="#1a202c"
      backColor="#ffffff"
      useSolidFill={true}
    />
  );
}
```

## Props API

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `textureUrl` | `string` | **required** | Path or URL to the sticker image |
| `peelAngle` | `number` | `180` | Peel angle in degrees (0-360) |
| `backgroundColor` | `string` | `"#1a202c"` | Background color of the scene |
| `backColor` | `string` | `"#ffffff"` | Color for the back side of the sticker |
| `useSolidFill` | `boolean` | `true` | If true, uses solid color for back; if false, uses tinted texture |
| `enableShadows` | `boolean` | `true` | Enable/disable shadow rendering |
| `width` | `string \| number` | `"100%"` | Width of the canvas container |
| `height` | `string \| number` | `"100%"` | Height of the canvas container |

## Example: Interactive Controls

```tsx
import React, { useState } from 'react';
import { SimpleStickerPeel } from './components/SimpleStickerPeel';

function App() {
  const [peelAngle, setPeelAngle] = useState(180);
  const [bgColor, setBgColor] = useState('#1a202c');

  return (
    <div>
      {/* Controls */}
      <div style={{ padding: '20px' }}>
        <label>
          Peel Angle: {peelAngle}°
          <input
            type="range"
            min="0"
            max="360"
            value={peelAngle}
            onChange={(e) => setPeelAngle(parseInt(e.target.value))}
          />
        </label>
        
        <label>
          Background:
          <input
            type="color"
            value={bgColor}
            onChange={(e) => setBgColor(e.target.value)}
          />
        </label>
      </div>

      {/* 3D Sticker */}
      <div style={{ width: '600px', height: '600px' }}>
        <SimpleStickerPeel
          textureUrl="/santa.png"
          peelAngle={peelAngle}
          backgroundColor={bgColor}
        />
      </div>
    </div>
  );
}
```

## What's Simplified vs Full Version?

### ✅ Kept (Simplified)
- Peel angle control
- Background color
- Back side color/fill options
- High-quality shadows and lighting
- Transparent PNG support

### ❌ Removed (Simplified)
- Camera rotation (fixed camera position)
- Grid floor
- Peel position/radius/direction sliders
- Light position controls (fixed optimal position)
- Wireframe mode
- All advanced lighting controls
- SMAA quality selector
- Shadow darkness/blur controls

### 🔧 Fixed Settings
All these are set to optimal defaults based on your current setup:

```typescript
{
  lightType: 'point',           // 13 point lights in a circle
  lightPosition: [3.5, 16, 11.5],
  lightCount: 13,
  lightSpread: 0.5,
  foldPosition: 0.68,
  foldWidth: 0.37,
  foldDirection: -48°,
  shadowQuality: 2048,
  highlightIntensity: 0.78,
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

## License

Same as the parent project.

