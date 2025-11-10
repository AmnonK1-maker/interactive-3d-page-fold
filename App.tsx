
import React, { useState, Suspense, useEffect, useRef, useMemo } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, Grid } from '@react-three/drei';
import { EffectComposer, SMAA } from '@react-three/postprocessing';
import * as THREE from 'three';
import { FoldableMesh } from './components/FoldableMesh';

// Unified light component that can render directional, spot, or point light
const LightComponent: React.FC<{
    lightType: 'directional' | 'spot' | 'point';
    position: [number, number, number];
    shadowMapSize: number;
    shadowEnabled: boolean;
    shadowBlurRadius: number;
    shadowBlurSamples: number;
    lightIntensity: number;
    lightCount: number;
    lightSpread: number;
    shadowDarkness: number;
    shadowBias: number;
}> = ({ lightType, position, shadowMapSize, shadowEnabled, shadowBlurRadius, shadowBlurSamples, lightIntensity, lightCount, lightSpread, shadowDarkness, shadowBias }) => {
    const directionalLightRefs = useRef<(THREE.DirectionalLight | null)[]>([]);
    const spotLightRefs = useRef<(THREE.SpotLight | null)[]>([]);
    const pointLightRefs = useRef<(THREE.PointLight | null)[]>([]);
    const targetRefs = useRef<(THREE.Object3D | null)[]>([]);
    
    // Calculate light positions in a circular pattern
    const lightPositions = useMemo(() => {
        if (lightCount === 1) return [position];
        
        const positions: [number, number, number][] = [];
        for (let i = 0; i < lightCount; i++) {
            const angle = (i / lightCount) * Math.PI * 2;
            const offsetX = Math.cos(angle) * lightSpread;
            const offsetZ = Math.sin(angle) * lightSpread;
            positions.push([
                position[0] + offsetX,
                position[1],
                position[2] + offsetZ
            ]);
        }
        return positions;
    }, [lightCount, lightSpread, position]);
    
    // Update shadow blur samples after lights are created
    useEffect(() => {
        const timer = setTimeout(() => {
            const refs = lightType === 'directional' ? directionalLightRefs.current : 
                        lightType === 'spot' ? spotLightRefs.current : 
                        pointLightRefs.current;
                        
            refs.forEach(lightRef => {
                if (lightRef && lightRef.shadow) {
                    lightRef.shadow.blurSamples = shadowBlurSamples;
                    if (lightRef.shadow.map) {
                        lightRef.shadow.map.dispose();
                        lightRef.shadow.map = null;
                    }
                }
            });
        }, 0);
        
        return () => clearTimeout(timer);
    }, [lightType, shadowBlurSamples, lightCount]);
    
    // Adjust intensity per light based on count
    const adjustedIntensity = lightIntensity / Math.sqrt(lightCount);
    // Only cast shadows if shadowDarkness > 0
    const shouldCastShadow = shadowEnabled && shadowDarkness > 0;
    
    return (
        <group>
            {lightPositions.map((lightPos, index) => (
                <group key={`light-group-${index}`}>
                    <object3D ref={(el) => { targetRefs.current[index] = el; }} position={[0, 0, 0]} />
                    
                    {lightType === 'directional' && (
                        <directionalLight
                            key={`dir-${index}-${shadowBlurRadius}-${shadowBlurSamples}-${shadowBias}`}
                            ref={(el) => { directionalLightRefs.current[index] = el; }}
                            position={lightPos}
                            intensity={adjustedIntensity}
                            castShadow={shouldCastShadow}
                            shadow-mapSize={[shadowMapSize, shadowMapSize]}
                            shadow-camera-left={-8}
                            shadow-camera-right={8}
                            shadow-camera-top={8}
                            shadow-camera-bottom={-8}
                            shadow-camera-near={0.5}
                            shadow-camera-far={40}
                            shadow-bias={shadowBias}
                            shadow-radius={shadowBlurRadius}
                        />
                    )}
                    
                    {lightType === 'spot' && (
                        <spotLight
                            key={`spot-${index}-${shadowBlurRadius}-${shadowBlurSamples}-${shadowBias}`}
                            ref={(el) => { spotLightRefs.current[index] = el; }}
                            position={lightPos}
                            target={targetRefs.current[index] || undefined}
                            intensity={adjustedIntensity * 50}
                            angle={Math.PI / 4}
                            penumbra={0.3}
                            distance={40}
                            decay={2}
                            castShadow={shouldCastShadow}
                            shadow-mapSize={[shadowMapSize, shadowMapSize]}
                            shadow-camera-near={1}
                            shadow-camera-far={40}
                            shadow-bias={shadowBias}
                            shadow-radius={shadowBlurRadius}
                        />
                    )}
                    
                    {lightType === 'point' && (
                        <pointLight
                            key={`point-${index}-${shadowBlurRadius}-${shadowBlurSamples}-${shadowBias}`}
                            ref={(el) => { pointLightRefs.current[index] = el; }}
                            position={lightPos}
                            intensity={adjustedIntensity * 50}
                            distance={40}
                            decay={2}
                            castShadow={shouldCastShadow}
                            shadow-mapSize={[shadowMapSize, shadowMapSize]}
                            shadow-camera-near={1}
                            shadow-camera-far={40}
                            shadow-bias={shadowBias}
                            shadow-radius={shadowBlurRadius}
                        />
                    )}
                    
                    {/* Visual indicator for light position */}
                    <mesh position={lightPos}>
                        <sphereGeometry args={[0.2, 16, 16]} />
                        <meshBasicMaterial color="#ffff00" opacity={0.5} transparent />
                    </mesh>
                </group>
            ))}
        </group>
    );
};

const createDefaultTexture = () => {
    const canvas = document.createElement('canvas');
    const size = 512;
    canvas.width = size;
    canvas.height = size;
    const context = canvas.getContext('2d');
    if (!context) return '';

    // Transparent background
    context.clearRect(0, 0, size, size);

    // Blue circle
    context.fillStyle = '#0077FF';
    context.beginPath();
    context.arc(size / 2, size / 2, size / 2, 0, 2 * Math.PI);
    context.fill();

    return canvas.toDataURL();
};


const App: React.FC = () => {
    const [textureUrl, setTextureUrl] = useState<string | null>(createDefaultTexture());
    const [backColor, setBackColor] = useState<string>("#333333");
    const [backFillColor, setBackFillColor] = useState<string>("#ffffff");
    const [useBackFill, setUseBackFill] = useState<boolean>(false);
    const [backAlphaTest, setBackAlphaTest] = useState<number>(0.18);
    const [foldAngle, setFoldAngle] = useState<number>(-Math.PI);
    const [foldPosition, setFoldPosition] = useState<number>(1.85);
    const [foldWidth, setFoldWidth] = useState<number>(0.37);
    const [foldDirection, setFoldDirection] = useState<number>(-Math.PI * 0.267);
    const [opacity, setOpacity] = useState<number>(1.0);
    const [showWireframe, setShowWireframe] = useState<boolean>(false);
    const [shadowEnabled, setShadowEnabled] = useState<boolean>(true);
    const [highlightIntensity, setHighlightIntensity] = useState<number>(0.54);
    const [lightDirection, setLightDirection] = useState<number>(Math.PI * 0.294);
    const [lightX, setLightX] = useState<number>(15);
    const [lightY, setLightY] = useState<number>(12);
    const [lightZ, setLightZ] = useState<number>(15);
    const [shadowMapSize, setShadowMapSize] = useState<number>(2048);
    const [shadowDarkness, setShadowDarkness] = useState<number>(0.0);
    const [shadowBlurRadius, setShadowBlurRadius] = useState<number>(4);
    const [shadowBlurSamples, setShadowBlurSamples] = useState<number>(8);
    const [lightType, setLightType] = useState<'directional' | 'spot' | 'point'>('directional');
    const [smaaPreset, setSmaaPreset] = useState<number>(2); // 0=LOW, 1=MEDIUM, 2=HIGH, 3=ULTRA
    const [lightIntensity, setLightIntensity] = useState<number>(2.0);
    const [ambientIntensity, setAmbientIntensity] = useState<number>(0.4);
    const [lightCount, setLightCount] = useState<number>(1);
    const [lightSpread, setLightSpread] = useState<number>(0.5);
    const [shadowBias, setShadowBias] = useState<number>(-0.003);

    // Calculate X,Y position from fold position and direction
    const peelX = foldPosition * Math.cos(foldDirection);
    const peelY = foldPosition * Math.sin(foldDirection);


    const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) {
            if (textureUrl && textureUrl.startsWith('blob:')) {
                URL.revokeObjectURL(textureUrl);
            }
            setTextureUrl(URL.createObjectURL(file));
        }
    };


    return (
        <main className="w-screen h-screen bg-gray-900 text-gray-100 flex flex-col items-center justify-center font-sans">
            <div className="absolute top-0 left-0 p-6 z-10 w-full md:w-auto">
                <h1 className="text-3xl md:text-4xl font-bold text-white mb-2">3D Sticker Peel Effect</h1>
                <p className="text-gray-400">Upload an image and use the sliders to peel the sticker.</p>
            </div>
            
            <div className="w-full h-full">
                <div className="w-full h-full cursor-grab active:cursor-grabbing">
                    <Canvas 
                        camera={{ position: [0, 5, 5], fov: 50 }}
                        shadows
                        gl={{ 
                            shadowMapType: THREE.VSMShadowMap,
                            antialias: false
                        }}
                    >
                        <ambientLight intensity={ambientIntensity + (1.0 - shadowDarkness) * 2.5} />
                        <hemisphereLight intensity={ambientIntensity + (1.0 - shadowDarkness) * 1.5} groundColor="#606060" />
                        <LightComponent
                            lightType={lightType}
                            position={[lightX, lightY, lightZ]}
                            shadowMapSize={shadowMapSize}
                            shadowEnabled={shadowEnabled}
                            shadowBlurRadius={shadowBlurRadius}
                            shadowBlurSamples={shadowBlurSamples}
                            lightIntensity={lightIntensity}
                            lightCount={lightCount}
                            lightSpread={lightSpread}
                            shadowDarkness={shadowDarkness}
                            shadowBias={shadowBias}
                        />
                        <Suspense fallback={null}>
                            {textureUrl && (
                                <FoldableMesh 
                                    key={textureUrl}
                                    textureUrl={textureUrl}
                                    backColor={useBackFill ? backFillColor : backColor}
                                    useBackTexture={!useBackFill}
                                    backAlphaTest={backAlphaTest}
                                    foldAngle={foldAngle}
                                    foldPosition={foldPosition}
                                    foldWidth={foldWidth}
                                    foldDirection={foldDirection}
                                    opacity={opacity}
                                    showWireframe={showWireframe}
                                    highlightIntensity={highlightIntensity}
                                    lightDirection={lightDirection}
                                    shadowDarkness={shadowDarkness}
                                />
                            )}
                        </Suspense>
                        <Grid position={[0, -1, 0]} infiniteGrid sectionColor={'#cccccc'} cellColor={'#d9d9d9'} fadeDistance={40} />
                        <OrbitControls 
                            enableZoom={true} 
                            enablePan={true}
                            autoRotate={false} 
                            minDistance={3} 
                            maxDistance={20}
                            mouseButtons={{
                                LEFT: THREE.MOUSE.ROTATE,
                                MIDDLE: THREE.MOUSE.DOLLY,
                                RIGHT: THREE.MOUSE.PAN
                            }}
                        />
                        <EffectComposer key={`composer-${smaaPreset}`} multisampling={0}>
                            <SMAA key={`smaa-${smaaPreset}`} preset={smaaPreset} edgeDetectionMode={smaaPreset} />
                        </EffectComposer>
                    </Canvas>
                </div>
            </div>

            <div className="absolute bottom-0 left-0 right-0 p-4 z-10 bg-gray-900/50 backdrop-blur-sm">
                <div className="max-w-7xl mx-auto space-y-4">
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-8 items-center gap-x-6 gap-y-4">
                    <div className="lg:col-span-1">
                        <label htmlFor="fold-angle-slider" className="block mb-2 text-sm font-medium text-gray-300">
                            Peel Angle: {Math.round(foldAngle * 180 / Math.PI)}°
                        </label>
                        <input
                            id="fold-angle-slider"
                            type="range"
                            min={-(Math.PI - 0.01)}
                            max={Math.PI - 0.01}
                            step="0.01"
                            value={foldAngle}
                            onChange={(e) => setFoldAngle(parseFloat(e.target.value))}
                            className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                        />
                    </div>
                     <div className="lg:col-span-1">
                        <label htmlFor="fold-position-slider" className="block mb-2 text-sm font-medium text-gray-300">
                            Position X:{peelX.toFixed(2)} Y:{peelY.toFixed(2)}
                        </label>
                        <input
                            id="fold-position-slider"
                            type="range"
                            min="-4"
                            max="4"
                            step="0.01"
                            value={foldPosition}
                            onChange={(e) => setFoldPosition(parseFloat(e.target.value))}
                            className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                        />
                    </div>
                     <div className="lg:col-span-1">
                        <label htmlFor="fold-width-slider" className="block mb-2 text-sm font-medium text-gray-300">
                            Peel Radius: {foldWidth.toFixed(2)}
                        </label>
                        <input
                            id="fold-width-slider"
                            type="range"
                            min="0.02"
                            max="3.0"
                            step="0.01"
                            value={foldWidth}
                            onChange={(e) => setFoldWidth(parseFloat(e.target.value))}
                            className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                        />
                    </div>
                    <div className="lg:col-span-1">
                        <label htmlFor="fold-direction-slider" className="block mb-2 text-sm font-medium text-gray-300">
                           Peel Dir: {Math.round(foldDirection * 180 / Math.PI)}°
                        </label>
                        <input
                            id="fold-direction-slider"
                            type="range"
                            min={-Math.PI}
                            max={Math.PI}
                            step="0.01"
                            value={foldDirection}
                            onChange={(e) => setFoldDirection(parseFloat(e.target.value))}
                            className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                        />
                    </div>
                     <div className="lg:col-span-1">
                        <label htmlFor="opacity-slider" className="block mb-2 text-sm font-medium text-gray-300">
                            Opacity
                        </label>
                        <input
                            id="opacity-slider"
                            type="range"
                            min="0"
                            max="1"
                            step="0.01"
                            value={opacity}
                            onChange={(e) => setOpacity(parseFloat(e.target.value))}
                            className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                        />
                    </div>
                     <div className="lg:col-span-1">
                        <label htmlFor="alpha-test-slider" className="block mb-2 text-sm font-medium text-gray-300">
                            Edge Cutoff: {backAlphaTest.toFixed(2)}
                        </label>
                        <input
                            id="alpha-test-slider"
                            type="range"
                            min="0.01"
                            max="0.95"
                            step="0.01"
                            value={backAlphaTest}
                            onChange={(e) => setBackAlphaTest(parseFloat(e.target.value))}
                            className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                        />
                    </div>
                </div>
                <div className="max-w-7xl mx-auto grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-8 items-center gap-x-6 gap-y-4 mt-4">
                    <div className="lg:col-span-1">
                        <label htmlFor="shadow-darkness-slider" className="block mb-2 text-sm font-medium text-gray-300">
                            Shadow Dark: {shadowDarkness.toFixed(2)}
                        </label>
                        <input
                            id="shadow-darkness-slider"
                            type="range"
                            min="0"
                            max="1"
                            step="0.01"
                            value={shadowDarkness}
                            onChange={(e) => setShadowDarkness(parseFloat(e.target.value))}
                            className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                        />
                    </div>
                    <div className="lg:col-span-1">
                        <label htmlFor="shadow-map-slider" className="block mb-2 text-sm font-medium text-gray-300">
                            Shadow Res: {shadowMapSize}
                        </label>
                        <input
                            id="shadow-map-slider"
                            type="range"
                            min="128"
                            max="2048"
                            step="128"
                            value={shadowMapSize}
                            onChange={(e) => setShadowMapSize(parseInt(e.target.value))}
                            className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                        />
                    </div>
                    <div className="lg:col-span-1">
                        <label htmlFor="highlight-slider" className="block mb-2 text-sm font-medium text-gray-300">
                            Highlight: {highlightIntensity.toFixed(2)}
                        </label>
                        <input
                            id="highlight-slider"
                            type="range"
                            min="0"
                            max="1"
                            step="0.01"
                            value={highlightIntensity}
                            onChange={(e) => setHighlightIntensity(parseFloat(e.target.value))}
                            className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                        />
                    </div>
                    <div className="lg:col-span-1">
                        <label htmlFor="light-x-slider" className="block mb-2 text-sm font-medium text-gray-300">
                            Light X: {lightX.toFixed(1)}
                        </label>
                        <input
                            id="light-x-slider"
                            type="range"
                            min="-20"
                            max="20"
                            step="0.5"
                            value={lightX}
                            onChange={(e) => setLightX(parseFloat(e.target.value))}
                            className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                        />
                    </div>
                    <div className="lg:col-span-1">
                        <label htmlFor="light-y-slider" className="block mb-2 text-sm font-medium text-gray-300">
                            Light Y: {lightY.toFixed(1)}
                        </label>
                        <input
                            id="light-y-slider"
                            type="range"
                            min="1"
                            max="30"
                            step="0.5"
                            value={lightY}
                            onChange={(e) => setLightY(parseFloat(e.target.value))}
                            className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                        />
                    </div>
                    <div className="lg:col-span-1">
                        <label htmlFor="light-z-slider" className="block mb-2 text-sm font-medium text-gray-300">
                            Light Z: {lightZ.toFixed(1)}
                        </label>
                        <input
                            id="light-z-slider"
                            type="range"
                            min="-20"
                            max="20"
                            step="0.5"
                            value={lightZ}
                            onChange={(e) => setLightZ(parseFloat(e.target.value))}
                            className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                        />
                    </div>
                </div>
                <div className="max-w-7xl mx-auto grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-8 items-center gap-x-6 gap-y-4 mt-4">
                    <div className="lg:col-span-1">
                        <label htmlFor="shadow-blur-radius-slider" className="block mb-2 text-sm font-medium text-gray-300">
                            Shadow Blur: {shadowBlurRadius.toFixed(1)}
                        </label>
                        <input
                            id="shadow-blur-radius-slider"
                            type="range"
                            min="0"
                            max="25"
                            step="0.5"
                            value={shadowBlurRadius}
                            onChange={(e) => setShadowBlurRadius(parseFloat(e.target.value))}
                            className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                        />
                    </div>
                    <div className="lg:col-span-1">
                        <label htmlFor="shadow-blur-samples-slider" className="block mb-2 text-sm font-medium text-gray-300">
                            Blur Samples: {shadowBlurSamples}
                        </label>
                        <input
                            id="shadow-blur-samples-slider"
                            type="range"
                            min="1"
                            max="25"
                            step="1"
                            value={shadowBlurSamples}
                            onChange={(e) => setShadowBlurSamples(parseInt(e.target.value))}
                            className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                        />
                    </div>
                    <div className="lg:col-span-1">
                        <label htmlFor="shadow-bias-slider" className="block mb-2 text-sm font-medium text-gray-300">
                            Shadow Bias: {shadowBias.toFixed(4)}
                        </label>
                        <input
                            id="shadow-bias-slider"
                            type="range"
                            min="-0.01"
                            max="0.001"
                            step="0.0001"
                            value={shadowBias}
                            onChange={(e) => setShadowBias(parseFloat(e.target.value))}
                            className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                        />
                    </div>
                    <div className="lg:col-span-1">
                        <label htmlFor="light-type-select" className="block mb-2 text-sm font-medium text-gray-300">
                            Light Type
                        </label>
                        <select
                            id="light-type-select"
                            value={lightType}
                            onChange={(e) => setLightType(e.target.value as 'directional' | 'spot' | 'point')}
                            className="w-full px-3 py-2 bg-gray-700 text-gray-100 rounded-lg border border-gray-600 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                        >
                            <option value="directional">Directional</option>
                            <option value="spot">Spot</option>
                            <option value="point">Point (Omni)</option>
                        </select>
                    </div>
                    <div className="lg:col-span-1">
                        <label htmlFor="smaa-preset-select" className="block mb-2 text-sm font-medium text-gray-300">
                            SMAA Quality
                        </label>
                        <select
                            id="smaa-preset-select"
                            value={smaaPreset}
                            onChange={(e) => setSmaaPreset(parseInt(e.target.value))}
                            className="w-full px-3 py-2 bg-gray-700 text-gray-100 rounded-lg border border-gray-600 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                        >
                            <option value="0">Low</option>
                            <option value="1">Medium</option>
                            <option value="2">High</option>
                            <option value="3">Ultra</option>
                        </select>
                    </div>
                    <div className="lg:col-span-1">
                        <label htmlFor="light-intensity-slider" className="block mb-2 text-sm font-medium text-gray-300">
                            Light: {lightIntensity.toFixed(1)}
                        </label>
                        <input
                            id="light-intensity-slider"
                            type="range"
                            min="0"
                            max="10"
                            step="0.1"
                            value={lightIntensity}
                            onChange={(e) => setLightIntensity(parseFloat(e.target.value))}
                            className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                        />
                    </div>
                    <div className="lg:col-span-1">
                        <label htmlFor="ambient-intensity-slider" className="block mb-2 text-sm font-medium text-gray-300">
                            Ambient: {ambientIntensity.toFixed(1)}
                        </label>
                        <input
                            id="ambient-intensity-slider"
                            type="range"
                            min="0"
                            max="2"
                            step="0.1"
                            value={ambientIntensity}
                            onChange={(e) => setAmbientIntensity(parseFloat(e.target.value))}
                            className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                        />
                    </div>
                    <div className="lg:col-span-1">
                        <label htmlFor="light-count-slider" className="block mb-2 text-sm font-medium text-gray-300">
                            Light Count: {lightCount}
                        </label>
                        <input
                            id="light-count-slider"
                            type="range"
                            min="1"
                            max="16"
                            step="1"
                            value={lightCount}
                            onChange={(e) => setLightCount(parseInt(e.target.value))}
                            className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                        />
                    </div>
                    <div className="lg:col-span-1">
                        <label htmlFor="light-spread-slider" className="block mb-2 text-sm font-medium text-gray-300">
                            Light Spread: {lightSpread.toFixed(1)}
                        </label>
                        <input
                            id="light-spread-slider"
                            type="range"
                            min="0"
                            max="5"
                            step="0.1"
                            value={lightSpread}
                            onChange={(e) => setLightSpread(parseFloat(e.target.value))}
                            className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                        />
                    </div>
                    <div className="lg:col-span-1 flex items-center pt-5">
                         <input
                            id="shadow-toggle"
                            type="checkbox"
                            checked={shadowEnabled}
                            onChange={(e) => setShadowEnabled(e.target.checked)}
                            className="w-4 h-4 text-indigo-600 bg-gray-700 border-gray-600 rounded focus:ring-indigo-500"
                        />
                        <label htmlFor="shadow-toggle" className="ml-2 text-sm font-medium text-gray-300 cursor-pointer">
                           Shadow
                        </label>
                    </div>
                    <div className="lg:col-span-1 flex items-center pt-5">
                         <input
                            id="wireframe-toggle"
                            type="checkbox"
                            checked={showWireframe}
                            onChange={(e) => setShowWireframe(e.target.checked)}
                            className="w-4 h-4 text-indigo-600 bg-gray-700 border-gray-600 rounded focus:ring-indigo-500"
                        />
                        <label htmlFor="wireframe-toggle" className="ml-2 text-sm font-medium text-gray-300 cursor-pointer">
                           Wireframe
                        </label>
                    </div>
                    <div className="w-full flex justify-center md:justify-end lg:col-span-2">
                        <label htmlFor="texture-upload" className="w-full text-center px-6 py-3 bg-indigo-600 text-white font-semibold rounded-lg shadow-md hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 focus:ring-offset-gray-900 cursor-pointer transition-colors duration-200">
                            Upload Texture
                        </label>
                        <input
                            id="texture-upload"
                            type="file"
                            accept="image/*"
                            onChange={handleFileChange}
                            className="hidden"
                        />
                    </div>
                </div>
                <div className="max-w-7xl mx-auto flex flex-wrap items-center gap-6">
                    <div className="flex items-center gap-3">
                        <input
                            id="use-back-fill"
                            type="checkbox"
                            checked={useBackFill}
                            onChange={(e) => setUseBackFill(e.target.checked)}
                            className="w-4 h-4 text-indigo-600 bg-gray-700 border-gray-600 rounded focus:ring-indigo-500"
                        />
                        <label htmlFor="use-back-fill" className="text-sm font-medium text-gray-300 cursor-pointer">
                            Use Solid Fill
                        </label>
                    </div>
                    
                    {!useBackFill ? (
                        <div className="flex items-center gap-3">
                            <label htmlFor="back-color-picker" className="text-sm font-medium text-gray-300">
                                Back Tint:
                            </label>
                            <input
                                id="back-color-picker"
                                type="color"
                                value={backColor}
                                onChange={(e) => setBackColor(e.target.value)}
                                className="w-12 h-8 rounded cursor-pointer bg-gray-700 border border-gray-600"
                            />
                            <span className="text-xs text-gray-400">Tints the back texture</span>
                        </div>
                    ) : (
                        <div className="flex items-center gap-3">
                            <label htmlFor="back-fill-color-picker" className="text-sm font-medium text-gray-300">
                                Fill Color:
                            </label>
                            <input
                                id="back-fill-color-picker"
                                type="color"
                                value={backFillColor}
                                onChange={(e) => setBackFillColor(e.target.value)}
                                className="w-12 h-8 rounded cursor-pointer bg-gray-700 border border-gray-600"
                            />
                            <span className="text-xs text-gray-400">Solid color (no texture)</span>
                        </div>
                    )}
                </div>
                </div>
            </div>
        </main>
    );
};

export default App;
