
import React, { useState, Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Grid } from '@react-three/drei';
import * as THREE from 'three';
import { FoldableMesh } from './components/FoldableMesh';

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
    const [backTextureUrl, setBackTextureUrl] = useState<string | null>(null);
    const [backColor, setBackColor] = useState<string>("#333333");
    const [backAlphaTest, setBackAlphaTest] = useState<number>(0.18);
    const [foldAngle, setFoldAngle] = useState<number>(1.8);
    const [foldPosition, setFoldPosition] = useState<number>(2.5);
    const [foldWidth, setFoldWidth] = useState<number>(0.8);
    const [foldDirection, setFoldDirection] = useState<number>(-Math.PI / 4);
    const [opacity, setOpacity] = useState<number>(1.0);
    const [showWireframe, setShowWireframe] = useState<boolean>(false);


    const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) {
            if (textureUrl && textureUrl.startsWith('blob:')) {
                URL.revokeObjectURL(textureUrl);
            }
            setTextureUrl(URL.createObjectURL(file));
        }
    };

    const handleBackFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) {
            if (backTextureUrl && backTextureUrl.startsWith('blob:')) {
                URL.revokeObjectURL(backTextureUrl);
            }
            setBackTextureUrl(URL.createObjectURL(file));
        }
    };

    const clearBackTexture = () => {
        if (backTextureUrl && backTextureUrl.startsWith('blob:')) {
            URL.revokeObjectURL(backTextureUrl);
        }
        setBackTextureUrl(null);
    };

    return (
        <main className="w-screen h-screen bg-gray-900 text-gray-100 flex flex-col items-center justify-center font-sans">
            <div className="absolute top-0 left-0 p-6 z-10 w-full md:w-auto">
                <h1 className="text-3xl md:text-4xl font-bold text-white mb-2">3D Sticker Peel Effect</h1>
                <p className="text-gray-400">Upload an image and use the sliders to peel the sticker.</p>
            </div>
            
            <div className="w-full h-full">
                <div className="w-full h-full cursor-grab active:cursor-grabbing">
                    <Canvas camera={{ position: [0, 5, 5], fov: 50 }}>
                        <ambientLight intensity={0.8} />
                        <hemisphereLight intensity={0.5} groundColor="black" />
                        <directionalLight
                            position={[5, 5, 5]}
                            intensity={2.5}
                        />
                        <Suspense fallback={null}>
                            {textureUrl && (
                                <FoldableMesh 
                                    key={textureUrl + (backTextureUrl || '')}
                                    textureUrl={textureUrl}
                                    backTextureUrl={backTextureUrl}
                                    backColor={backColor}
                                    backAlphaTest={backAlphaTest}
                                    foldAngle={foldAngle}
                                    foldPosition={foldPosition}
                                    foldWidth={foldWidth}
                                    foldDirection={foldDirection}
                                    opacity={opacity}
                                    showWireframe={showWireframe}
                                />
                            )}
                        </Suspense>
                        <Grid position={[0, -1, 0]} infiniteGrid sectionColor={'#cccccc'} cellColor={'#d9d9d9'} fadeDistance={40} />
                        <OrbitControls enableZoom={true} autoRotate={false} minDistance={3} maxDistance={20} />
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
                            Peel Position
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
                            Peel Radius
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
                <div className="max-w-7xl mx-auto flex flex-wrap items-center gap-4">
                    <div className="flex items-center gap-3">
                        <label htmlFor="back-color-picker" className="text-sm font-medium text-gray-300">
                            Back Color:
                        </label>
                        <input
                            id="back-color-picker"
                            type="color"
                            value={backColor}
                            onChange={(e) => setBackColor(e.target.value)}
                            className="w-12 h-8 rounded cursor-pointer bg-gray-700 border border-gray-600"
                        />
                    </div>
                    <div className="flex gap-2">
                        <label htmlFor="back-texture-upload" className="px-4 py-2 bg-indigo-600 text-white text-sm font-semibold rounded-lg shadow-md hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 focus:ring-offset-gray-900 cursor-pointer transition-colors duration-200">
                            {backTextureUrl ? 'Change Back Texture' : 'Upload Back Texture'}
                        </label>
                        <input
                            id="back-texture-upload"
                            type="file"
                            accept="image/*"
                            onChange={handleBackFileChange}
                            className="hidden"
                        />
                        {backTextureUrl && (
                            <button
                                onClick={clearBackTexture}
                                className="px-4 py-2 bg-red-600 text-white text-sm font-semibold rounded-lg shadow-md hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 focus:ring-offset-gray-900 cursor-pointer transition-colors duration-200"
                            >
                                Clear Back Texture
                            </button>
                        )}
                    </div>
                </div>
                </div>
            </div>
        </main>
    );
};

export default App;
