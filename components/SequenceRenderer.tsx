import React, { useState, useRef, useEffect } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { FoldableMesh } from './FoldableMesh';
import { WindAnimation } from '../utils/noise';
import { useLoader } from '@react-three/fiber';
import {
    SequenceFrame,
    loadPNGSequence,
    captureFrame,
    downloadDataUrl,
    downloadSequenceAsZip,
    padFrameNumber,
    RenderProgress
} from '../utils/sequenceProcessor';
import { VideoEncoder } from '../utils/videoEncoder';

interface SequenceRendererProps {
    peelPosition?: number;
    peelRadius?: number;
    peelDirection?: number;
    backgroundColor?: string;
    backColor?: string;
    useSolidFill?: boolean;
    shadowDarkness?: number;
    highlight?: number;
    enableWind?: boolean;
    windSpeed?: number;
    windAmplitude?: number;
}

export const SequenceRenderer: React.FC<SequenceRendererProps> = ({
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
}) => {
    const [sequence, setSequence] = useState<SequenceFrame[]>([]);
    const [previewFrame, setPreviewFrame] = useState<number>(0);
    const [fps, setFps] = useState<number>(30);
    const [isRendering, setIsRendering] = useState<boolean>(false);
    const [renderProgress, setRenderProgress] = useState<RenderProgress | null>(null);
    const [renderedFrames, setRenderedFrames] = useState<string[]>([]);
    const [windPreview, setWindPreview] = useState<boolean>(false);
    const [, forceUpdate] = useState({});
    const [isEncodingVideo, setIsEncodingVideo] = useState<boolean>(false);
    const [videoProgress, setVideoProgress] = useState<string>('');
    const [sourceDimensions, setSourceDimensions] = useState<{width: number, height: number} | null>(null);
    
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const windRef = useRef<WindAnimation | null>(null);
    const animationFrameRef = useRef<number | null>(null);
    const frameReadyRef = useRef<(() => void) | null>(null);
    const previousFrameHashRef = useRef<string>('');
    const videoEncoderRef = useRef<VideoEncoder | null>(null);

    // Derived values
    const currentFrameData = sequence[previewFrame];
    const duration = sequence.length / fps;

    // Initialize wind animation for preview
    useEffect(() => {
        if ((enableWind || windPreview) && sequence.length > 0) {
            const duration = sequence.length / fps;
            const newWind = new WindAnimation(duration, windSpeed, windAmplitude);
            // Reset to start time for consistent rendering
            newWind.reset(0);
            windRef.current = newWind;
        } else {
            windRef.current = null;
        }
    }, [enableWind, windPreview, sequence.length, fps, windSpeed, windAmplitude]);

    // Handle file upload
    const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const files = event.target.files;
        if (!files || files.length === 0) return;

        try {
            const frames = await loadPNGSequence(files);
            setSequence(frames);
            setPreviewFrame(0);
            setRenderedFrames([]);
            setWindPreview(false);
            console.log(`Loaded ${frames.length} frames`);
            
            // Get dimensions from first frame to use for rendering
            if (frames.length > 0) {
                const img = new Image();
                img.onload = () => {
                    setSourceDimensions({ width: img.width, height: img.height });
                    console.log(`Source image dimensions: ${img.width}x${img.height}`);
                };
                img.src = frames[0].dataUrl;
            }
        } catch (error) {
            console.error('Error loading sequence:', error);
            alert('Failed to load PNG sequence. Please ensure all files are valid images.');
        }
    };

    // Toggle wind preview animation
    const toggleWindPreview = () => {
        setWindPreview(!windPreview);
    };

    // Wind preview animation loop
    useEffect(() => {
        if (windPreview && !isRendering) {
            const animate = () => {
                // Force re-render to update wind animation
                forceUpdate({});
                animationFrameRef.current = requestAnimationFrame(animate);
            };
            animationFrameRef.current = requestAnimationFrame(animate);
        }
        
        return () => {
            if (animationFrameRef.current !== null) {
                cancelAnimationFrame(animationFrameRef.current);
                animationFrameRef.current = null;
            }
        };
    }, [windPreview, isRendering]);

    // Signal when frame is rendered and ready for capture
    useEffect(() => {
        if (isRendering && frameReadyRef.current && currentFrameData) {
            console.log(`Loading texture for frame ${previewFrame + 1}, dataUrl length: ${currentFrameData.dataUrl.length}`);
            
            // For sequence rendering, we need to ensure the texture is actually loaded
            // Create an image to verify the dataUrl is valid and loaded
            const img = new Image();
            img.onload = () => {
                console.log(`Texture loaded for frame ${previewFrame + 1}, waiting for WebGL render...`);
                // Image loaded, now wait MUCH longer for WebGL and React Three Fiber to process
                // The texture needs to be uploaded to GPU, materials updated, and scene re-rendered
                setTimeout(() => {
                    requestAnimationFrame(() => {
                        requestAnimationFrame(() => {
                            requestAnimationFrame(() => {
                                requestAnimationFrame(() => {
                                    console.log(`Frame ${previewFrame + 1} ready for capture`);
                                    if (frameReadyRef.current) {
                                        frameReadyRef.current();
                                        frameReadyRef.current = null;
                                    }
                                });
                            });
                        });
                    });
                }, 300); // Increased from immediate to 300ms
            };
            img.onerror = () => {
                console.error(`Failed to load texture for frame ${previewFrame + 1}`);
                if (frameReadyRef.current) {
                    frameReadyRef.current();
                    frameReadyRef.current = null;
                }
            };
            img.src = currentFrameData.dataUrl;
        }
    }, [previewFrame, isRendering, currentFrameData]);

    // Render sequence frame by frame
    const renderSequence = async () => {
        if (sequence.length === 0) return;
        if (!canvasRef.current) {
            alert('Canvas not ready. Please wait and try again.');
            return;
        }

        // Stop wind preview if active
        setWindPreview(false);
        
        setIsRendering(true);
        setRenderProgress({ current: 0, total: sequence.length, percentage: 0 });
        previousFrameHashRef.current = ''; // Reset hash tracking
        
        const rendered: string[] = [];

        // Reinitialize wind for rendering with proper timing
        if (enableWind && windRef.current) {
            const duration = sequence.length / fps;
            windRef.current = new WindAnimation(duration, windSpeed, windAmplitude);
            windRef.current.reset(0); // Start from time 0
        }

        // Render each frame with proper timing - use async iteration to prevent blocking
        for (let i = 0; i < sequence.length; i++) {
            console.log(`Starting frame ${i + 1}/${sequence.length}`);
            
            // Clear React Three Fiber's texture loader cache for previous frame
            if (i > 0 && sequence[i - 1]) {
                try {
                    const prevUrl = `${sequence[i - 1].dataUrl}#${i - 1}`;
                    useLoader.clear(THREE.TextureLoader, prevUrl);
                    console.log(`Cleared cache for frame ${i}`);
                } catch (e) {
                    console.log('Cache clear failed:', e);
                }
            }
            
            // Set up the frame ready callback BEFORE updating the frame
            const frameReadyPromise = new Promise<void>((resolve) => {
                frameReadyRef.current = resolve;
            });
            
            // Update frame - this will trigger React re-render and eventually the useEffect
            setPreviewFrame(i);
            
            // Wait for the useEffect to signal the frame is ready
            const timeoutPromise = new Promise<void>((_, reject) => {
                setTimeout(() => reject(new Error('Frame render timeout')), 5000);
            });
            
            try {
                await Promise.race([frameReadyPromise, timeoutPromise]);
            } catch (error) {
                console.error(`Frame ${i} render timeout, continuing anyway`);
            }
            
            // Extra wait for complex renders (shadows, textures, etc.)
            // This is critical - Three.js needs time to upload texture to GPU and re-render
            await new Promise(resolve => setTimeout(resolve, 400));
            
            if (!canvasRef.current) {
                console.warn(`Frame ${i}: Canvas not available`);
                continue;
            }
            
            // Verify frame has content AND has changed from previous
            const ctx = canvasRef.current.getContext('2d', { willReadFrequently: true });
            if (ctx) {
                const width = canvasRef.current.width;
                const height = canvasRef.current.height;
                const imageData = ctx.getImageData(0, 0, width, height);
                const hasContent = imageData.data.some((val, idx) => idx % 4 === 3 && val > 0);
                
                // Create a simple hash from sample pixels to detect if frame changed
                const samplePoints = [
                    { x: Math.floor(width * 0.25), y: Math.floor(height * 0.25) },
                    { x: Math.floor(width * 0.5), y: Math.floor(height * 0.5) },
                    { x: Math.floor(width * 0.75), y: Math.floor(height * 0.75) },
                ];
                let hash = '';
                for (const point of samplePoints) {
                    const idx = (point.y * width + point.x) * 4;
                    hash += `${imageData.data[idx]},${imageData.data[idx+1]},${imageData.data[idx+2]},${imageData.data[idx+3]};`;
                }
                
                if (!hasContent) {
                    console.warn(`Frame ${i + 1} appears empty`);
                }
                
                if (i > 0 && hash === previousFrameHashRef.current) {
                    console.warn(`Frame ${i + 1} appears identical to previous frame! Hash: ${hash.substring(0, 50)}...`);
                } else {
                    console.log(`Frame ${i + 1} is unique. Hash: ${hash.substring(0, 50)}...`);
                }
                
                previousFrameHashRef.current = hash;
            }
            
            // Capture frame
            let frameData: string | undefined;
            try {
                frameData = await captureFrame(canvasRef.current, 'png');
                
                // Validate the frame data before adding
                if (frameData && frameData.startsWith('data:image/png')) {
                    rendered.push(frameData);
                    console.log(`Frame ${i + 1}/${sequence.length} captured (${Math.round(frameData.length / 1024)}KB)`);
                } else {
                    console.error(`Frame ${i + 1}: Invalid frame data`);
                    frameData = undefined;
                }
            } catch (error) {
                console.error(`Frame ${i + 1}: Capture failed:`, error);
                frameData = undefined;
            }
            
            // Update progress
            setRenderProgress({
                current: i + 1,
                total: sequence.length,
                percentage: ((i + 1) / sequence.length) * 100,
                frame: frameData
            });
            
            // Yield to browser for UI responsiveness
            await new Promise(resolve => setTimeout(resolve, 10));
        }

        setRenderedFrames(rendered);
        setIsRendering(false);
        setRenderProgress(null);

        console.log(`Rendered ${rendered.length} frames with alpha channel`);
        alert(`Rendering complete! ${rendered.length} frames ready.\n\n📦 Download ZIP - Save all frames as individual PNGs\n🎥 Create WebM Video - Automatically encode to video with alpha (no install needed)`);
    };

    // Download individual frame
    const downloadFrame = (index: number) => {
        if (renderedFrames[index]) {
            const paddedNum = padFrameNumber(index, sequence.length);
            downloadDataUrl(renderedFrames[index], `frame_${paddedNum}.png`);
        }
    };

    // Download all frames as ZIP
    const downloadAsZip = async () => {
        if (renderedFrames.length === 0) {
            alert('No rendered frames to download. Please render the sequence first.');
            return;
        }

        try {
            console.log(`Creating ZIP with ${renderedFrames.length} frames...`);
            await downloadSequenceAsZip(renderedFrames, 'frame', 'png');
            alert(`Successfully downloaded ${renderedFrames.length} frames as ZIP!`);
        } catch (error) {
            console.error('Error creating ZIP:', error);
            alert(`Failed to create ZIP file: ${error instanceof Error ? error.message : 'Unknown error'}. Check console for details.`);
        }
    };

    // Create WebM video from rendered frames
    const createVideo = async () => {
        if (renderedFrames.length === 0) {
            alert('No rendered frames available. Please render the sequence first.');
            return;
        }

        setIsEncodingVideo(true);
        setVideoProgress('Initializing FFmpeg...');

        try {
            // Initialize video encoder if not already done
            if (!videoEncoderRef.current) {
                videoEncoderRef.current = new VideoEncoder();
            }

            // Load FFmpeg WebAssembly
            await videoEncoderRef.current.load((progress) => {
                setVideoProgress(`Loading FFmpeg... ${progress}%`);
            });

            // Filter out any invalid frames before encoding
            const validFrames = renderedFrames.filter((frame, idx) => {
                if (!frame || !frame.startsWith('data:image/png')) {
                    console.warn(`Skipping invalid frame at index ${idx}`);
                    return false;
                }
                return true;
            });

            if (validFrames.length === 0) {
                throw new Error('No valid frames to encode');
            }

            console.log(`Encoding ${validFrames.length} valid frames out of ${renderedFrames.length} total`);

            // Convert frames to WebM
            const blob = await videoEncoderRef.current.convertToWebM(
                validFrames,
                fps,
                'sequence_with_alpha.webm',
                (status) => {
                    setVideoProgress(status);
                }
            );

            // Download the video
            videoEncoderRef.current.downloadVideo(blob, 'sequence_with_alpha.webm');

            setVideoProgress('');
            setIsEncodingVideo(false);
            alert(`Video created successfully! ${validFrames.length} frames @ ${fps} FPS with alpha channel.`);
        } catch (error) {
            console.error('Error creating video:', error);
            setVideoProgress('');
            setIsEncodingVideo(false);
            alert(`Failed to create video: ${error instanceof Error ? error.message : 'Unknown error'}. Check console for details.`);
        }
    };

    // Fixed settings
    const FIXED_SETTINGS = {
        opacity: 1.0,
        lightX: 2.5,
        lightY: 12,
        lightZ: 8,
        backAlphaTest: 0.18,
        lightType: 'point' as const,
        lightIntensity: 2.0,
        ambientIntensity: 0.4,
        lightCount: 13,
        lightSpread: 0.4,
        shadowBias: -0.003,
        shadowMapSize: 2048,
        shadowBlurRadius: 4,
        shadowBlurSamples: 8,
    };

    // Calculate wind offset - for preview use real-time, for render use frame time
    const getWindOffset = () => {
        if (!windRef.current) {
            return { position: 0, direction: 0 };
        }
        
        // For wind preview, use real-time animation cycling through the loop
        if (windPreview && !isRendering) {
            const currentTime = performance.now() / 1000;
            // Use modulo to cycle through the animation loop
            const loopTime = currentTime % duration;
            return windRef.current.getWindOffset(loopTime);
        }
        
        // For rendering or when wind is enabled, use exact frame-based time
        if (enableWind || isRendering) {
            const time = (previewFrame / sequence.length) * duration;
            return windRef.current.getWindOffset(time);
        }
        
        return { position: 0, direction: 0 };
    };

    const windOffset = getWindOffset();
    const animatedPosition = peelPosition + windOffset.position;
    const animatedDirection = peelDirection + windOffset.direction;

    return (
        <div style={{ display: 'flex', height: '100%', width: '100%', backgroundColor: '#1a1a1a', overflow: 'hidden' }}>
            {/* Left Panel - Controls */}
            <div style={{
                width: '350px',
                minWidth: '350px',
                backgroundColor: '#2a2a2a',
                color: 'white',
                padding: '20px',
                overflowY: 'auto',
                borderRight: '1px solid #444',
                height: '100%'
            }}>
                <h2 style={{ marginTop: 0, fontSize: '20px', marginBottom: '20px' }}>
                    PNG Sequence Renderer
                </h2>

                {/* Upload Section */}
                <div style={{ marginBottom: '25px', paddingBottom: '20px', borderBottom: '1px solid #444' }}>
                    <label style={{
                        display: 'block',
                        marginBottom: '10px',
                        fontWeight: 'bold',
                        fontSize: '14px'
                    }}>
                        Upload PNG Sequence:
                    </label>
                    <input
                        type="file"
                        multiple
                        accept="image/png,image/webp"
                        onChange={handleFileUpload}
                        style={{
                            width: '100%',
                            padding: '8px',
                            backgroundColor: '#3a3a3a',
                            border: '1px solid #555',
                            borderRadius: '4px',
                            color: 'white',
                            cursor: 'pointer'
                        }}
                    />
                    {sequence.length > 0 && (
                        <div style={{ marginTop: '10px', fontSize: '13px', color: '#aaa' }}>
                            ✓ {sequence.length} frames loaded
                            <br />
                            Duration: {duration.toFixed(2)}s @ {fps} fps
                        </div>
                    )}
                </div>

                        {/* Preview Controls */}
                {sequence.length > 0 && (
                    <>
                        <div style={{ marginBottom: '25px', paddingBottom: '20px', borderBottom: '1px solid #444' }}>
                            <label style={{ display: 'block', marginBottom: '10px', fontWeight: 'bold' }}>
                                Preview Controls
                            </label>
                            
                            <div style={{ marginBottom: '15px' }}>
                                <label style={{ fontSize: '13px', display: 'block', marginBottom: '5px' }}>
                                    Frame: {previewFrame + 1} / {sequence.length}
                                </label>
                                <input
                                    type="range"
                                    min="0"
                                    max={sequence.length - 1}
                                    value={previewFrame}
                                    onChange={(e) => setPreviewFrame(parseInt(e.target.value))}
                                    style={{ width: '100%' }}
                                />
                                <small style={{ fontSize: '11px', color: '#888' }}>
                                    Scrub to preview different frames
                                </small>
                            </div>

                            <div style={{ marginBottom: '15px' }}>
                                <label style={{ fontSize: '13px', display: 'block', marginBottom: '5px' }}>
                                    Output FPS: {fps}
                                </label>
                                <input
                                    type="range"
                                    min="1"
                                    max="60"
                                    value={fps}
                                    onChange={(e) => setFps(parseInt(e.target.value))}
                                    style={{ width: '100%' }}
                                />
                                <small style={{ fontSize: '11px', color: '#888' }}>
                                    Duration: {(sequence.length / fps).toFixed(2)}s
                                </small>
                            </div>

                            <button
                                onClick={toggleWindPreview}
                                disabled={!enableWind}
                                style={{
                                    width: '100%',
                                    padding: '10px',
                                    backgroundColor: windPreview ? '#d32f2f' : (enableWind ? '#4caf50' : '#555'),
                                    color: 'white',
                                    border: 'none',
                                    borderRadius: '4px',
                                    cursor: enableWind ? 'pointer' : 'not-allowed',
                                    fontWeight: 'bold'
                                }}
                            >
                                {windPreview ? '⏸ Stop Wind Preview' : '▶ Preview Wind Animation'}
                            </button>
                            {!enableWind && (
                                <small style={{ fontSize: '11px', color: '#888', display: 'block', marginTop: '5px' }}>
                                    Enable wind in settings to preview
                                </small>
                            )}
                        </div>

                        {/* Render & Export */}
                        <div style={{ marginBottom: '25px', paddingBottom: '20px', borderBottom: '1px solid #444' }}>
                            <label style={{ display: 'block', marginBottom: '10px', fontWeight: 'bold' }}>
                                Render & Export
                            </label>
                            
                            {isRendering && renderProgress && (
                                <div style={{ marginBottom: '15px' }}>
                                    <div style={{ fontSize: '13px', marginBottom: '5px' }}>
                                        Rendering: {renderProgress.current} / {renderProgress.total} ({renderProgress.percentage.toFixed(1)}%)
                                    </div>
                                    <div style={{
                                        width: '100%',
                                        height: '20px',
                                        backgroundColor: '#3a3a3a',
                                        borderRadius: '10px',
                                        overflow: 'hidden'
                                    }}>
                                        <div style={{
                                            width: `${renderProgress.percentage}%`,
                                            height: '100%',
                                            backgroundColor: '#4caf50',
                                            transition: 'width 0.3s'
                                        }} />
                                    </div>
                                </div>
                            )}

                            <button
                                onClick={renderSequence}
                                disabled={isRendering || isEncodingVideo}
                                style={{
                                    width: '100%',
                                    padding: '10px',
                                    marginBottom: '10px',
                                    backgroundColor: isRendering ? '#555' : '#2196f3',
                                    color: 'white',
                                    border: 'none',
                                    borderRadius: '4px',
                                    cursor: isRendering || isEncodingVideo ? 'not-allowed' : 'pointer',
                                    fontWeight: 'bold'
                                }}
                            >
                                🎬 Render PNG Sequence
                            </button>

                            {renderedFrames.length > 0 && (
                                <>
                                    <button
                                        onClick={downloadAsZip}
                                        disabled={isEncodingVideo}
                                        style={{
                                            width: '100%',
                                            padding: '10px',
                                            marginBottom: '10px',
                                            backgroundColor: isEncodingVideo ? '#555' : '#ff9800',
                                            color: 'white',
                                            border: 'none',
                                            borderRadius: '4px',
                                            cursor: isEncodingVideo ? 'not-allowed' : 'pointer',
                                            fontWeight: 'bold'
                                        }}
                                    >
                                        📦 Download ZIP ({renderedFrames.length} frames)
                                    </button>

                                    <button
                                        onClick={createVideo}
                                        disabled={isEncodingVideo}
                                        style={{
                                            width: '100%',
                                            padding: '10px',
                                            backgroundColor: isEncodingVideo ? '#555' : '#9c27b0',
                                            color: 'white',
                                            border: 'none',
                                            borderRadius: '4px',
                                            cursor: isEncodingVideo ? 'not-allowed' : 'pointer',
                                            fontWeight: 'bold'
                                        }}
                                    >
                                        🎥 Create WebM Video (with alpha)
                                    </button>

                                    {isEncodingVideo && videoProgress && (
                                        <div style={{
                                            marginTop: '10px',
                                            padding: '10px',
                                            backgroundColor: '#3a3a3a',
                                            borderRadius: '4px',
                                            fontSize: '13px',
                                            color: '#4caf50'
                                        }}>
                                            {videoProgress}
                                        </div>
                                    )}
                                </>
                            )}
                        </div>

                        {/* Info */}
                        <div style={{ fontSize: '12px', color: '#888', lineHeight: '1.6', backgroundColor: '#333', padding: '10px', borderRadius: '4px' }}>
                            <strong>✨ Alpha Channel Export:</strong>
                            <br />
                            • Output has transparent background
                            <br />
                            • PNG export preserves full alpha
                            <br />
                            • WebM with alpha (VP9 codec)
                            <br />
                            • Checkered pattern = transparency
                            <br />
                            <br />
                            <strong>🎥 Video Creation:</strong>
                            <br />
                            After rendering, click "Create WebM Video" to automatically encode frames to video with alpha using FFmpeg WebAssembly (runs in browser, no install needed)
                            <br />
                            <br />
                            <strong>💡 Tip:</strong>
                            <br />
                            Use "Preview Wind" to see animation in real-time without loading all frames
                        </div>
                    </>
                )}
            </div>

            {/* Right Panel - 3D Preview */}
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
                <div style={{ 
                    flex: 1, 
                    position: 'relative',
                    backgroundColor,
                    backgroundImage: 'linear-gradient(45deg, #808080 25%, transparent 25%), linear-gradient(-45deg, #808080 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #808080 75%), linear-gradient(-45deg, transparent 75%, #808080 75%)',
                    backgroundSize: '20px 20px',
                    backgroundPosition: '0 0, 0 10px, 10px -10px, -10px 0px',
                    overflow: 'hidden'
                }}>
                    {currentFrameData && (
                        <Canvas
                            style={{ width: '100%', height: '100%' }}
                            camera={{ position: [0, 6, 0], fov: 35, near: 0.1, far: 100 }}
                            shadows
                            gl={{
                                shadowMapType: THREE.VSMShadowMap,
                                antialias: true,
                                preserveDrawingBuffer: true, // Required for capturing frames
                                alpha: true, // Enable alpha channel
                            }}
                            onCreated={({ gl, scene, size, camera }) => {
                                canvasRef.current = gl.domElement;
                                // Make background transparent
                                gl.setClearColor(0x000000, 0); // Black with 0 alpha
                                scene.background = null; // No background
                                
                                // Use source image dimensions for rendering to avoid upscaling
                                // This saves memory, reduces FFmpeg WASM memory usage, and produces better quality
                                if (sourceDimensions) {
                                    console.log(`Source image dimensions: ${sourceDimensions.width}x${sourceDimensions.height}`);
                                    console.log(`Viewport dimensions: ${size.width}x${size.height}`);
                                    
                                    // Render at source resolution (no upscaling or retina scaling)
                                    gl.setPixelRatio(1); // Use 1:1 pixel ratio
                                    gl.setSize(sourceDimensions.width, sourceDimensions.height, false);
                                    
                                    console.log(`Canvas rendering at: ${sourceDimensions.width}x${sourceDimensions.height} (source resolution)`);
                                } else {
                                    // Fallback to viewport size with limited pixel ratio
                                    const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
                                    gl.setPixelRatio(pixelRatio);
                                    gl.setSize(size.width, size.height, false);
                                    console.log(`Canvas rendering at: ${size.width * pixelRatio}x${size.height * pixelRatio} (viewport resolution)`);
                                }
                                
                                // Look at center of mesh
                                camera.lookAt(0, 0, 0);
                                camera.updateProjectionMatrix();
                            }}
                        >
                            {/* Lighting */}
                            <ambientLight intensity={FIXED_SETTINGS.ambientIntensity + (1.0 - shadowDarkness) * 2.5} />
                            <hemisphereLight intensity={FIXED_SETTINGS.ambientIntensity + (1.0 - shadowDarkness) * 1.5} groundColor="#606060" />
                            
                            {/* Point lights */}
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
                                            castShadow={shadowDarkness > 0}
                                            shadow-mapSize={[FIXED_SETTINGS.shadowMapSize, FIXED_SETTINGS.shadowMapSize]}
                                            shadow-camera-near={1}
                                            shadow-camera-far={40}
                                            shadow-bias={FIXED_SETTINGS.shadowBias}
                                            shadow-radius={FIXED_SETTINGS.shadowBlurRadius}
                                        />
                                    );
                                })}
                            </group>

                            {/* The sticker mesh - scaled to fit better in frame */}
                            <group scale={[0.8, 0.8, 0.8]} position={[0, 0, 0]}>
                                <FoldableMesh
                                    key={isRendering ? `render-frame-${previewFrame}` : `preview-frame-${previewFrame}`}
                                    textureUrl={isRendering ? `${currentFrameData.dataUrl}#${previewFrame}` : currentFrameData.dataUrl}
                                    backColor={backColor}
                                    useBackTexture={!useSolidFill}
                                    backAlphaTest={FIXED_SETTINGS.backAlphaTest}
                                    foldAngle={-(180 * Math.PI / 180)}
                                    foldPosition={animatedPosition}
                                    foldWidth={peelRadius}
                                    foldDirection={(animatedDirection * Math.PI / 180)}
                                    opacity={1.0}
                                    showWireframe={false}
                                    highlightIntensity={highlight}
                                    lightDirection={0}
                                    shadowDarkness={shadowDarkness}
                                />
                            </group>
                        </Canvas>
                    )}
                    {!currentFrameData && (
                        <div style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            height: '100%',
                            color: '#666',
                            fontSize: '18px'
                        }}>
                            Upload PNG sequence to begin
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

