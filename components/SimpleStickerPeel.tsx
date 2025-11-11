import React, { useState, Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';
import { FoldableMesh } from './FoldableMesh';

interface SimpleStickerPeelProps {
    /** The texture/image URL to display */
    textureUrl: string;
    /** Peel angle in degrees (0-360) */
    peelAngle?: number;
    /** Background color */
    backgroundColor?: string;
    /** Back side color (when using solid fill) */
    backColor?: string;
    /** Use solid fill for back side instead of texture */
    useSolidFill?: boolean;
    /** Enable/disable shadows */
    enableShadows?: boolean;
    /** Canvas width */
    width?: string | number;
    /** Canvas height */
    height?: string | number;
}

/**
 * SimpleStickerPeel - A simplified 3D sticker peel effect component
 * 
 * Usage:
 * ```tsx
 * <SimpleStickerPeel 
 *   textureUrl="/path/to/image.png"
 *   peelAngle={180}
 *   backgroundColor="#1a202c"
 *   backColor="#ffffff"
 *   useSolidFill={true}
 * />
 * ```
 */
export const SimpleStickerPeel: React.FC<SimpleStickerPeelProps> = ({
    textureUrl,
    peelAngle = 180,
    backgroundColor = '#1a202c',
    backColor = '#ffffff',
    useSolidFill = true,
    enableShadows = true,
    width = '100%',
    height = '100%',
}) => {
    // Convert angle from degrees to radians (inverted)
    const foldAngleRadians = -(peelAngle * Math.PI / 180);

    // Fixed settings (based on your defaults)
    const FIXED_SETTINGS = {
        foldPosition: 0.68,
        foldWidth: 0.37,
        foldDirection: -Math.PI * 0.267,
        opacity: 1.0,
        highlightIntensity: 0.78,
        lightX: 3.5,
        lightY: 16,
        lightZ: 11.5,
        shadowDarkness: 0.57,
        backAlphaTest: 0.18,
        lightType: 'point' as const,
        lightIntensity: 2.0,
        ambientIntensity: 0.4,
        lightCount: 13,
        lightSpread: 0.5,
        shadowBias: -0.003,
        shadowMapSize: 2048,
        shadowBlurRadius: 4,
        shadowBlurSamples: 8,
    };

    return (
        <div style={{ width, height, backgroundColor }}>
            <Canvas
                camera={{ position: [0, 5, 5], fov: 50 }}
                shadows
                gl={{
                    shadowMapType: THREE.VSMShadowMap,
                    antialias: false
                }}
            >
                {/* Lighting */}
                <ambientLight intensity={FIXED_SETTINGS.ambientIntensity + (1.0 - FIXED_SETTINGS.shadowDarkness) * 2.5} />
                <hemisphereLight intensity={FIXED_SETTINGS.ambientIntensity + (1.0 - FIXED_SETTINGS.shadowDarkness) * 1.5} groundColor="#606060" />
                
                {/* Point lights in circular pattern */}
                <group>
                    {Array.from({ length: FIXED_SETTINGS.lightCount }).map((_, i) => {
                        const angle = (i / FIXED_SETTINGS.lightCount) * Math.PI * 2;
                        const offsetX = Math.cos(angle) * FIXED_SETTINGS.lightSpread;
                        const offsetZ = Math.sin(angle) * FIXED_SETTINGS.lightSpread;
                        const adjustedIntensity = FIXED_SETTINGS.lightIntensity / Math.sqrt(FIXED_SETTINGS.lightCount);

                        return (
                            <pointLight
                                key={i}
                                position={[
                                    FIXED_SETTINGS.lightX + offsetX,
                                    FIXED_SETTINGS.lightY,
                                    FIXED_SETTINGS.lightZ + offsetZ
                                ]}
                                intensity={adjustedIntensity * 50}
                                distance={40}
                                decay={2}
                                castShadow={enableShadows && FIXED_SETTINGS.shadowDarkness > 0}
                                shadow-mapSize={[FIXED_SETTINGS.shadowMapSize, FIXED_SETTINGS.shadowMapSize]}
                                shadow-camera-near={1}
                                shadow-camera-far={40}
                                shadow-bias={FIXED_SETTINGS.shadowBias}
                                shadow-radius={FIXED_SETTINGS.shadowBlurRadius}
                            />
                        );
                    })}
                </group>

                {/* The sticker mesh */}
                <Suspense fallback={null}>
                    <FoldableMesh
                        textureUrl={textureUrl}
                        backColor={backColor}
                        useBackTexture={!useSolidFill}
                        backAlphaTest={FIXED_SETTINGS.backAlphaTest}
                        foldAngle={foldAngleRadians}
                        foldPosition={FIXED_SETTINGS.foldPosition}
                        foldWidth={FIXED_SETTINGS.foldWidth}
                        foldDirection={FIXED_SETTINGS.foldDirection}
                        opacity={FIXED_SETTINGS.opacity}
                        showWireframe={false}
                        highlightIntensity={FIXED_SETTINGS.highlightIntensity}
                        lightDirection={0}
                        shadowDarkness={FIXED_SETTINGS.shadowDarkness}
                    />
                </Suspense>
            </Canvas>
        </div>
    );
};

