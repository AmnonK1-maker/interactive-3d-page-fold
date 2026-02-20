import React, { useState, Suspense, useRef, useEffect } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { FoldableMesh } from './FoldableMesh';
import { VideoFoldableMesh } from './VideoFoldableMesh';
import { WindAnimation } from '../utils/noise';

interface AnimatedStickerPeelProps {
    /** The texture/image/video URL to display */
    textureUrl: string;
    /** Is this a video texture? */
    isVideo?: boolean;
    /** Video element ref (if using video) */
    videoElement?: HTMLVideoElement;
    /** Base peel position (distance from center) */
    peelPosition?: number;
    /** Base peel radius (width of the fold) */
    peelRadius?: number;
    /** Base peel direction in degrees (-180 to 180) */
    peelDirection?: number;
    /** Background color */
    backgroundColor?: string;
    /** Back side color (when using solid fill) */
    backColor?: string;
    /** Use solid fill for back side instead of texture */
    useSolidFill?: boolean;
    /** Shadow darkness (0-1) */
    shadowDarkness?: number;
    /** Highlight intensity (0-1) */
    highlight?: number;
    /** Enable wind animation */
    enableWind?: boolean;
    /** Wind speed (0-5) - how fast the wind moves */
    windSpeed?: number;
    /** Wind amplitude (0-1) - how strong the wind effect is */
    windAmplitude?: number;
    /** Loop duration in seconds (for seamless wind loop) */
    loopDuration?: number;
    /** Enable/disable shadows */
    enableShadows?: boolean;
    /** Canvas width */
    width?: string | number;
    /** Canvas height */
    height?: string | number;
}

/**
 * Internal component that handles the wind animation
 */
const AnimatedMesh: React.FC<{
    textureUrl: string;
    isVideo: boolean;
    videoElement?: HTMLVideoElement;
    basePeelPosition: number;
    basePeelRadius: number;
    basePeelDirection: number;
    backColor: string;
    useBackTexture: boolean;
    backAlphaTest: number;
    highlight: number;
    shadowDarkness: number;
    enableWind: boolean;
    windSpeed: number;
    windAmplitude: number;
    loopDuration: number;
}> = ({
    textureUrl,
    isVideo,
    videoElement,
    basePeelPosition,
    basePeelRadius,
    basePeelDirection,
    backColor,
    useBackTexture,
    backAlphaTest,
    highlight,
    shadowDarkness,
    enableWind,
    windSpeed,
    windAmplitude,
    loopDuration,
}) => {
    const windRef = useRef<WindAnimation | null>(null);
    const [animatedPosition, setAnimatedPosition] = useState(basePeelPosition);
    const [animatedDirection, setAnimatedDirection] = useState(basePeelDirection);

    // Initialize wind animation
    useEffect(() => {
        if (enableWind) {
            windRef.current = new WindAnimation(loopDuration, windSpeed, windAmplitude);
        } else {
            windRef.current = null;
        }
    }, [enableWind, loopDuration, windSpeed, windAmplitude]);

    // Update wind animation parameters
    useEffect(() => {
        if (windRef.current) {
            windRef.current.speed = windSpeed;
            windRef.current.amplitude = windAmplitude;
            windRef.current.setDuration(loopDuration);
        }
    }, [windSpeed, windAmplitude, loopDuration]);

    // Animate on each frame
    useFrame((state) => {
        if (enableWind && windRef.current) {
            const currentTime = state.clock.getElapsedTime();
            const offset = windRef.current.getWindOffset(currentTime);
            
            setAnimatedPosition(basePeelPosition + offset.position);
            setAnimatedDirection(basePeelDirection + offset.direction);
        } else {
            setAnimatedPosition(basePeelPosition);
            setAnimatedDirection(basePeelDirection);
        }
    });

    const foldAngleRadians = -(180 * Math.PI / 180);
    const foldDirectionRadians = (animatedDirection * Math.PI / 180);

    // Use VideoFoldableMesh for video, FoldableMesh for images
    if (isVideo && videoElement) {
        return (
            <VideoFoldableMesh
                videoElement={videoElement}
                backColor={backColor}
                useBackTexture={!useBackTexture}
                backAlphaTest={backAlphaTest}
                foldAngle={foldAngleRadians}
                foldPosition={animatedPosition}
                foldWidth={basePeelRadius}
                foldDirection={foldDirectionRadians}
                opacity={1.0}
                showWireframe={false}
                highlightIntensity={highlight}
                lightDirection={0}
                shadowDarkness={shadowDarkness}
            />
        );
    }

    return (
        <FoldableMesh
            textureUrl={textureUrl}
            backColor={backColor}
            useBackTexture={!useBackTexture}
            backAlphaTest={backAlphaTest}
            foldAngle={foldAngleRadians}
            foldPosition={animatedPosition}
            foldWidth={basePeelRadius}
            foldDirection={foldDirectionRadians}
            opacity={1.0}
            showWireframe={false}
            highlightIntensity={highlight}
            lightDirection={0}
            shadowDarkness={shadowDarkness}
        />
    );
};

/**
 * AnimatedStickerPeel - 3D sticker peel effect with video support and wind animation
 * 
 * Supports:
 * - Static images (PNG, JPG)
 * - Video textures (MP4, WebM)
 * - Wind animation with seamless looping
 * - PNG sequences (via video element)
 */
export const AnimatedStickerPeel: React.FC<AnimatedStickerPeelProps> = ({
    textureUrl,
    isVideo = false,
    videoElement,
    peelPosition = 0.68,
    peelRadius = 0.37,
    peelDirection = -48,
    backgroundColor = '#1a202c',
    backColor = '#ffffff',
    useSolidFill = true,
    shadowDarkness = 0.57,
    highlight = 0.78,
    enableWind = false,
    windSpeed = 1,
    windAmplitude = 0.5,
    loopDuration = 10,
    enableShadows = true,
    width = '100%',
    height = '100%',
}) => {
    // Fixed settings (based on defaults)
    const FIXED_SETTINGS = {
        opacity: 1.0,
        lightX: 3.5,
        lightY: 16,
        lightZ: 11.5,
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
                camera={{ position: [0, 8, 0], fov: 50 }}
                shadows
                gl={{
                    shadowMapType: THREE.VSMShadowMap,
                    antialias: false
                }}
            >
                {/* Lighting */}
                <ambientLight intensity={FIXED_SETTINGS.ambientIntensity + (1.0 - shadowDarkness) * 2.5} />
                <hemisphereLight intensity={FIXED_SETTINGS.ambientIntensity + (1.0 - shadowDarkness) * 1.5} groundColor="#606060" />
                
                {/* Point lights in circular pattern */}
                <group>
                    {Array.from({ length: FIXED_SETTINGS.lightCount }).map((_, i) => {
                        const angle = (i / FIXED_SETTINGS.lightCount) * Math.PI * 2;
                        const radius = FIXED_SETTINGS.lightSpread;
                        const offsetX = Math.cos(angle) * radius;
                        const offsetZ = Math.sin(angle) * radius;
                        
                        const adjustedIntensity = FIXED_SETTINGS.lightIntensity / FIXED_SETTINGS.lightCount;
                        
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
                                castShadow={enableShadows && shadowDarkness > 0}
                                shadow-mapSize={[FIXED_SETTINGS.shadowMapSize, FIXED_SETTINGS.shadowMapSize]}
                                shadow-camera-near={1}
                                shadow-camera-far={40}
                                shadow-bias={FIXED_SETTINGS.shadowBias}
                                shadow-radius={FIXED_SETTINGS.shadowBlurRadius}
                            />
                        );
                    })}
                </group>

                {/* The animated sticker mesh */}
                <Suspense fallback={null}>
                    <AnimatedMesh
                        textureUrl={textureUrl}
                        isVideo={isVideo}
                        videoElement={videoElement}
                        basePeelPosition={peelPosition}
                        basePeelRadius={peelRadius}
                        basePeelDirection={peelDirection}
                        backColor={backColor}
                        useBackTexture={useSolidFill}
                        backAlphaTest={FIXED_SETTINGS.backAlphaTest}
                        highlight={highlight}
                        shadowDarkness={shadowDarkness}
                        enableWind={enableWind}
                        windSpeed={windSpeed}
                        windAmplitude={windAmplitude}
                        loopDuration={loopDuration}
                    />
                </Suspense>
            </Canvas>
        </div>
    );
};

