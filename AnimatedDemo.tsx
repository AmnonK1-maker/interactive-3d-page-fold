import React, { useState, useRef } from 'react';
import { AnimatedStickerPeel } from './components/AnimatedStickerPeel';

// Create default texture (same as main app)
const createDefaultTexture = () => {
    const canvas = document.createElement('canvas');
    const size = 512;
    canvas.width = size;
    canvas.height = size;
    const context = canvas.getContext('2d');
    if (!context) return '';

    context.clearRect(0, 0, size, size);
    context.fillStyle = '#0077FF';
    context.beginPath();
    context.arc(size / 2, size / 2, size / 2, 0, 2 * Math.PI);
    context.fill();

    return canvas.toDataURL();
};

/**
 * Demo showing AnimatedStickerPeel with video support and wind animation
 */
const AnimatedDemo: React.FC = () => {
    const [peelPosition, setPeelPosition] = useState<number>(0.68);
    const [peelRadius, setPeelRadius] = useState<number>(0.37);
    const [peelDirection, setPeelDirection] = useState<number>(-48);
    const [backgroundColor, setBackgroundColor] = useState<string>('#1a202c');
    const [backColor, setBackColor] = useState<string>('#ffffff');
    const [useSolidFill, setUseSolidFill] = useState<boolean>(true);
    const [shadowDarkness, setShadowDarkness] = useState<number>(0.57);
    const [highlight, setHighlight] = useState<number>(0.78);
    
    // Wind animation controls
    const [enableWind, setEnableWind] = useState<boolean>(true);
    const [windSpeed, setWindSpeed] = useState<number>(1.0);
    const [windAmplitude, setWindAmplitude] = useState<number>(0.3);
    const [loopDuration, setLoopDuration] = useState<number>(10);
    
    // Media controls
    const [textureUrl, setTextureUrl] = useState<string>(createDefaultTexture());
    const [isVideo, setIsVideo] = useState<boolean>(false);
    const [videoElement, setVideoElement] = useState<HTMLVideoElement | undefined>(undefined);
    const videoRef = useRef<HTMLVideoElement>(null);

    const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;

        const fileType = file.type;
        const url = URL.createObjectURL(file);

        if (fileType.startsWith('video/')) {
            // It's a video file
            setIsVideo(true);
            
            // Create video element
            const video = document.createElement('video');
            video.src = url;
            video.loop = true;
            video.muted = true;
            video.playsInline = true;
            video.autoplay = true;
            
            video.addEventListener('loadeddata', () => {
                video.play();
                setVideoElement(video);
                setTextureUrl(url);
            });
        } else {
            // It's an image
            setIsVideo(false);
            setVideoElement(undefined);
            setTextureUrl(url);
        }
    };

    return (
        <div style={{ width: '100vw', height: '100vh', display: 'flex', flexDirection: 'column' }}>
            {/* Controls */}
            <div style={{
                padding: '20px',
                backgroundColor: 'rgba(26, 32, 44, 0.95)',
                color: 'white',
                maxHeight: '40vh',
                overflowY: 'auto',
            }}>
                <h2 style={{ margin: '0 0 15px 0', fontSize: '18px', fontWeight: 'bold' }}>
                    Animated Sticker Peel - Video & Wind Support
                </h2>

                {/* File Upload */}
                <div style={{ marginBottom: '20px', paddingBottom: '15px', borderBottom: '1px solid #444' }}>
                    <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>
                        Upload Image or Video:
                    </label>
                    <input
                        type="file"
                        accept="image/*,video/*"
                        onChange={handleFileChange}
                        style={{ color: 'white' }}
                    />
                    <div style={{ fontSize: '12px', color: '#888', marginTop: '5px' }}>
                        {isVideo ? '🎥 Video mode' : '🖼️ Image mode'}
                    </div>
                </div>

                {/* Wind Animation Controls */}
                <div style={{ 
                    marginBottom: '20px', 
                    paddingBottom: '15px', 
                    borderBottom: '1px solid #444',
                    backgroundColor: 'rgba(255, 255, 255, 0.05)',
                    padding: '15px',
                    borderRadius: '5px'
                }}>
                    <div style={{ display: 'flex', alignItems: 'center', marginBottom: '10px' }}>
                        <label>
                            <input
                                type="checkbox"
                                checked={enableWind}
                                onChange={(e) => setEnableWind(e.target.checked)}
                            />
                            {' '}<strong>Enable Wind Animation</strong>
                        </label>
                    </div>
                    
                    {enableWind && (
                        <>
                            <div style={{ marginBottom: '10px' }}>
                                <label>Wind Speed: {windSpeed.toFixed(2)}</label>
                                <input
                                    type="range"
                                    min="0.1"
                                    max="5"
                                    step="0.1"
                                    value={windSpeed}
                                    onChange={(e) => setWindSpeed(parseFloat(e.target.value))}
                                    style={{ display: 'block', width: '100%' }}
                                />
                                <small style={{ color: '#999' }}>How fast the wind moves</small>
                            </div>

                            <div style={{ marginBottom: '10px' }}>
                                <label>Wind Amplitude: {windAmplitude.toFixed(2)}</label>
                                <input
                                    type="range"
                                    min="0"
                                    max="2"
                                    step="0.05"
                                    value={windAmplitude}
                                    onChange={(e) => setWindAmplitude(parseFloat(e.target.value))}
                                    style={{ display: 'block', width: '100%' }}
                                />
                                <small style={{ color: '#999' }}>Strength of the wind effect</small>
                            </div>

                            <div>
                                <label>Loop Duration: {loopDuration.toFixed(1)}s</label>
                                <input
                                    type="range"
                                    min="2"
                                    max="30"
                                    step="0.5"
                                    value={loopDuration}
                                    onChange={(e) => setLoopDuration(parseFloat(e.target.value))}
                                    style={{ display: 'block', width: '100%' }}
                                />
                                <small style={{ color: '#999' }}>Duration of seamless loop</small>
                            </div>
                        </>
                    )}
                </div>

                {/* Peel Controls */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '15px' }}>
                    <div>
                        <label>Peel Position: {peelPosition.toFixed(2)}</label>
                        <input
                            type="range"
                            min="0"
                            max="2"
                            step="0.01"
                            value={peelPosition}
                            onChange={(e) => setPeelPosition(parseFloat(e.target.value))}
                            style={{ display: 'block', width: '100%' }}
                        />
                    </div>

                    <div>
                        <label>Peel Radius: {peelRadius.toFixed(2)}</label>
                        <input
                            type="range"
                            min="0.1"
                            max="1"
                            step="0.01"
                            value={peelRadius}
                            onChange={(e) => setPeelRadius(parseFloat(e.target.value))}
                            style={{ display: 'block', width: '100%' }}
                        />
                    </div>

                    <div>
                        <label>Peel Direction: {peelDirection}°</label>
                        <input
                            type="range"
                            min="-180"
                            max="180"
                            value={peelDirection}
                            onChange={(e) => setPeelDirection(parseInt(e.target.value))}
                            style={{ display: 'block', width: '100%' }}
                        />
                    </div>

                    <div>
                        <label>Shadow Darkness: {shadowDarkness.toFixed(2)}</label>
                        <input
                            type="range"
                            min="0"
                            max="1"
                            step="0.01"
                            value={shadowDarkness}
                            onChange={(e) => setShadowDarkness(parseFloat(e.target.value))}
                            style={{ display: 'block', width: '100%' }}
                        />
                    </div>

                    <div>
                        <label>Highlight: {highlight.toFixed(2)}</label>
                        <input
                            type="range"
                            min="0"
                            max="1"
                            step="0.01"
                            value={highlight}
                            onChange={(e) => setHighlight(parseFloat(e.target.value))}
                            style={{ display: 'block', width: '100%' }}
                        />
                    </div>

                    <div>
                        <label>Background: </label>
                        <input
                            type="color"
                            value={backgroundColor}
                            onChange={(e) => setBackgroundColor(e.target.value)}
                        />
                    </div>

                    <div>
                        <label>
                            <input
                                type="checkbox"
                                checked={useSolidFill}
                                onChange={(e) => setUseSolidFill(e.target.checked)}
                            />
                            {' '}Use Solid Fill
                        </label>
                    </div>

                    {useSolidFill && (
                        <div>
                            <label>Back Color: </label>
                            <input
                                type="color"
                                value={backColor}
                                onChange={(e) => setBackColor(e.target.value)}
                            />
                        </div>
                    )}
                </div>
            </div>

            {/* The 3D Sticker */}
            <div style={{ flex: 1 }}>
                <AnimatedStickerPeel
                    textureUrl={textureUrl}
                    isVideo={isVideo}
                    videoElement={videoElement}
                    peelPosition={peelPosition}
                    peelRadius={peelRadius}
                    peelDirection={peelDirection}
                    backgroundColor={backgroundColor}
                    backColor={backColor}
                    useSolidFill={useSolidFill}
                    shadowDarkness={shadowDarkness}
                    highlight={highlight}
                    enableWind={enableWind}
                    windSpeed={windSpeed}
                    windAmplitude={windAmplitude}
                    loopDuration={loopDuration}
                />
            </div>
        </div>
    );
};

export default AnimatedDemo;

