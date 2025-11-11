import React, { useState } from 'react';
import { SimpleStickerPeel } from './components/SimpleStickerPeel';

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
 * Example of how to use SimpleStickerPeel in another app
 */
const SimpleDemo: React.FC = () => {
    const [peelAngle, setPeelAngle] = useState<number>(180);
    const [backgroundColor, setBackgroundColor] = useState<string>('#1a202c');
    const [backColor, setBackColor] = useState<string>('#ffffff');
    const [useSolidFill, setUseSolidFill] = useState<boolean>(true);
    const [textureUrl, setTextureUrl] = useState<string>(createDefaultTexture());

    const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) {
            setTextureUrl(URL.createObjectURL(file));
        }
    };

    return (
        <div style={{ width: '100vw', height: '100vh', display: 'flex', flexDirection: 'column' }}>
            {/* Simple Controls */}
            <div style={{
                padding: '20px',
                backgroundColor: 'rgba(26, 32, 44, 0.9)',
                color: 'white',
                display: 'flex',
                gap: '20px',
                alignItems: 'center',
                flexWrap: 'wrap'
            }}>
                <div>
                    <label>Peel Angle: {peelAngle}°</label>
                    <input
                        type="range"
                        min="0"
                        max="360"
                        value={peelAngle}
                        onChange={(e) => setPeelAngle(parseInt(e.target.value))}
                        style={{ display: 'block', width: '200px' }}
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

                <div>
                    <input
                        type="file"
                        accept="image/*"
                        onChange={handleFileChange}
                        style={{ color: 'white' }}
                    />
                </div>
            </div>

            {/* The 3D Sticker */}
            <div style={{ flex: 1 }}>
                <SimpleStickerPeel
                    textureUrl={textureUrl}
                    peelAngle={peelAngle}
                    backgroundColor={backgroundColor}
                    backColor={backColor}
                    useSolidFill={useSolidFill}
                />
            </div>
        </div>
    );
};

export default SimpleDemo;

