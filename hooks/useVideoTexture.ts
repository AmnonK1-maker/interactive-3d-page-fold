import { useEffect, useState, useRef } from 'react';
import * as THREE from 'three';

/**
 * Custom hook to create and manage video textures
 */
export function useVideoTexture(videoElement: HTMLVideoElement | undefined, gl: THREE.WebGLRenderer): THREE.VideoTexture | null {
    const [videoTexture, setVideoTexture] = useState<THREE.VideoTexture | null>(null);
    const textureRef = useRef<THREE.VideoTexture | null>(null);

    useEffect(() => {
        if (!videoElement) {
            if (textureRef.current) {
                textureRef.current.dispose();
                textureRef.current = null;
            }
            setVideoTexture(null);
            return;
        }

        // Create video texture
        const texture = new THREE.VideoTexture(videoElement);
        texture.wrapS = THREE.ClampToEdgeWrapping;
        texture.wrapT = THREE.ClampToEdgeWrapping;
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.minFilter = THREE.LinearFilter;
        texture.magFilter = THREE.LinearFilter;
        texture.anisotropy = gl.capabilities.getMaxAnisotropy();
        texture.generateMipmaps = false; // Videos don't need mipmaps
        texture.needsUpdate = true;

        textureRef.current = texture;
        setVideoTexture(texture);

        // Cleanup
        return () => {
            if (textureRef.current) {
                textureRef.current.dispose();
                textureRef.current = null;
            }
        };
    }, [videoElement, gl]);

    return videoTexture;
}









