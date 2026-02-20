import React, { useState } from 'react';
import { SequenceRenderer } from './components/SequenceRenderer';

/**
 * Demo for PNG Sequence Renderer
 */
const SequenceDemo: React.FC = () => {
    const [peelPosition, setPeelPosition] = useState<number>(0.68);
    const [peelRadius, setPeelRadius] = useState<number>(0.37);
    const [peelDirection, setPeelDirection] = useState<number>(-48);
    const [backgroundColor, setBackgroundColor] = useState<string>('#1a202c');
    const [backColor, setBackColor] = useState<string>('#ffffff');
    const [useSolidFill, setUseSolidFill] = useState<boolean>(true);
    const [shadowDarkness, setShadowDarkness] = useState<number>(0.57);
    const [highlight, setHighlight] = useState<number>(0.78);
    const [enableWind, setEnableWind] = useState<boolean>(false);
    const [windSpeed, setWindSpeed] = useState<number>(1.0);
    const [windAmplitude, setWindAmplitude] = useState<number>(0.3);
    const [showControls, setShowControls] = useState<boolean>(false);

    return (
        <div style={{ display: 'flex', height: '100vh', backgroundColor: '#1a1a1a', overflow: 'hidden' }}>
            {/* Settings Panel (collapsible) */}
            {showControls && (
                <div style={{
                    width: '300px',
                    backgroundColor: '#2a2a2a',
                    color: 'white',
                    padding: '20px',
                    overflowY: 'auto',
                    borderRight: '1px solid #444',
                    height: '100vh',
                    zIndex: 10
                }}>
                    <h3 style={{ marginTop: 0, marginBottom: '15px' }}>Effect Settings</h3>
                    
                    <div style={{ 
                        fontSize: '12px', 
                        color: '#4caf50', 
                        backgroundColor: 'rgba(76, 175, 80, 0.1)', 
                        padding: '10px', 
                        borderRadius: '4px',
                        marginBottom: '20px',
                        border: '1px solid rgba(76, 175, 80, 0.3)'
                    }}>
                        ✨ <strong>Alpha Channel Enabled</strong>
                        <br />
                        Export includes transparent background
                    </div>

                    {/* Wind Settings */}
                    <div style={{ marginBottom: '20px', paddingBottom: '15px', borderBottom: '1px solid #444' }}>
                        <label>
                            <input
                                type="checkbox"
                                checked={enableWind}
                                onChange={(e) => setEnableWind(e.target.checked)}
                            />
                            {' '}<strong>Enable Wind Animation</strong>
                        </label>
                        
                        {enableWind && (
                            <>
                                <div style={{ marginTop: '10px' }}>
                                    <label style={{ fontSize: '13px' }}>Wind Speed: {windSpeed.toFixed(1)}</label>
                                    <input
                                        type="range"
                                        min="0.1"
                                        max="5"
                                        step="0.1"
                                        value={windSpeed}
                                        onChange={(e) => setWindSpeed(parseFloat(e.target.value))}
                                        style={{ display: 'block', width: '100%' }}
                                    />
                                </div>
                                <div style={{ marginTop: '10px' }}>
                                    <label style={{ fontSize: '13px' }}>Wind Amplitude: {windAmplitude.toFixed(2)}</label>
                                    <input
                                        type="range"
                                        min="0"
                                        max="2"
                                        step="0.05"
                                        value={windAmplitude}
                                        onChange={(e) => setWindAmplitude(parseFloat(e.target.value))}
                                        style={{ display: 'block', width: '100%' }}
                                    />
                                </div>
                            </>
                        )}
                    </div>

                    {/* Peel Settings */}
                    <div style={{ marginBottom: '20px', paddingBottom: '15px', borderBottom: '1px solid #444' }}>
                        <div style={{ marginBottom: '10px' }}>
                            <label style={{ fontSize: '13px' }}>Peel Position: {peelPosition.toFixed(2)}</label>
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

                        <div style={{ marginBottom: '10px' }}>
                            <label style={{ fontSize: '13px' }}>Peel Radius: {peelRadius.toFixed(2)}</label>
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

                        <div style={{ marginBottom: '10px' }}>
                            <label style={{ fontSize: '13px' }}>Peel Direction: {peelDirection}°</label>
                            <input
                                type="range"
                                min="-180"
                                max="180"
                                value={peelDirection}
                                onChange={(e) => setPeelDirection(parseInt(e.target.value))}
                                style={{ display: 'block', width: '100%' }}
                            />
                        </div>
                    </div>

                    {/* Visual Settings */}
                    <div style={{ marginBottom: '20px' }}>
                        <div style={{ marginBottom: '10px' }}>
                            <label style={{ fontSize: '13px' }}>Shadow Darkness: {shadowDarkness.toFixed(2)}</label>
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

                        <div style={{ marginBottom: '10px' }}>
                            <label style={{ fontSize: '13px' }}>Highlight: {highlight.toFixed(2)}</label>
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

                        <div style={{ marginBottom: '10px' }}>
                            <label style={{ fontSize: '13px' }}>Background Color: </label>
                            <input
                                type="color"
                                value={backgroundColor}
                                onChange={(e) => setBackgroundColor(e.target.value)}
                            />
                        </div>

                        <div style={{ marginBottom: '10px' }}>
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
                            <div style={{ marginBottom: '10px' }}>
                                <label style={{ fontSize: '13px' }}>Back Color: </label>
                                <input
                                    type="color"
                                    value={backColor}
                                    onChange={(e) => setBackColor(e.target.value)}
                                />
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* Main Content */}
            <div style={{ flex: 1, position: 'relative', height: '100vh', overflow: 'hidden' }}>
                {/* Toggle Button */}
                <button
                    onClick={() => setShowControls(!showControls)}
                    style={{
                        position: 'absolute',
                        top: '10px',
                        left: '10px',
                        zIndex: 1000,
                        padding: '10px 15px',
                        backgroundColor: 'rgba(42, 42, 42, 0.95)',
                        color: 'white',
                        border: '1px solid #555',
                        borderRadius: '4px',
                        cursor: 'pointer',
                        fontWeight: 'bold',
                        boxShadow: '0 2px 8px rgba(0,0,0,0.3)'
                    }}
                >
                    {showControls ? '← Hide' : '☰ Settings'}
                </button>

                <SequenceRenderer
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
                />
            </div>
        </div>
    );
};

export default SequenceDemo;

