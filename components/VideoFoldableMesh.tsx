import React, { useRef, useMemo, useEffect } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { useVideoTexture } from '../hooks/useVideoTexture';

interface VideoFoldableMeshProps {
    videoElement: HTMLVideoElement;
    backColor: string;
    useBackTexture: boolean;
    backAlphaTest: number;
    foldAngle: number;
    foldPosition: number;
    foldWidth: number;
    foldDirection: number;
    opacity: number;
    showWireframe: boolean;
    highlightIntensity: number;
    lightDirection: number;
    shadowDarkness: number;
}

const SEGMENTS = 128;

export const VideoFoldableMesh: React.FC<VideoFoldableMeshProps> = ({ 
    videoElement, 
    backColor, 
    useBackTexture, 
    backAlphaTest, 
    foldAngle, 
    foldPosition, 
    foldWidth, 
    foldDirection, 
    opacity, 
    showWireframe, 
    highlightIntensity, 
    lightDirection, 
    shadowDarkness 
}) => {
    const meshRef = useRef<THREE.Mesh>(null!);
    const backMaterialRef = useRef<THREE.MeshStandardMaterial>(null!);
    const frontMaterialRef = useRef<THREE.MeshStandardMaterial>(null!);
    
    const { gl } = useThree();
    const texture = useVideoTexture(videoElement, gl);

    useEffect(() => {
        if (texture) {
            texture.needsUpdate = true;
        }
    }, [texture]);

    useEffect(() => {
        if (!backMaterialRef.current || !texture) return;
        
        // Update back material based on mode
        if (useBackTexture) {
            // Use texture with color tint
            backMaterialRef.current.map = texture;
            backMaterialRef.current.alphaMap = null;
            backMaterialRef.current.color.set(backColor);
            delete (backMaterialRef.current as any).userData.solidFillMode;
        } else {
            // Use solid color with texture's alpha
            backMaterialRef.current.map = null;
            backMaterialRef.current.alphaMap = texture;
            backMaterialRef.current.color.set(backColor);
            (backMaterialRef.current as any).userData.solidFillMode = true;
        }
        
        backMaterialRef.current.needsUpdate = true;
    }, [useBackTexture, backColor, texture]);

    // Geometry setup (same as FoldableMesh)
    const geometry = useMemo(() => {
        const geom = new THREE.PlaneGeometry(4, 4, SEGMENTS, SEGMENTS);
        geom.rotateX(-Math.PI / 2);
        return geom;
    }, []);

    // Shader modification for alpha handling
    const onBeforeCompileBack = (shader: THREE.Shader) => {
        const isSolidFill = !(backMaterialRef.current as any)?.userData?.solidFillMode;
        if (!isSolidFill) {
            shader.fragmentShader = shader.fragmentShader.replace(
                '#include <alphamap_fragment>',
                `
                #ifdef USE_ALPHAMAP
                    diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).a;
                #endif
                `
            );
        }
    };

    // Update geometry on each frame
    useFrame(() => {
        if (!meshRef.current || !texture) return;

        const positions = meshRef.current.geometry.attributes.position;
        const vertex = new THREE.Vector3();
        const foldLine = new THREE.Vector2(
            Math.cos(foldDirection),
            Math.sin(foldDirection)
        );

        for (let i = 0; i < positions.count; i++) {
            vertex.fromBufferAttribute(positions, i);
            const vertexPos2D = new THREE.Vector2(vertex.x, vertex.z);
            const distanceFromFoldLine = vertexPos2D.dot(foldLine);
            let foldIntensity = (distanceFromFoldLine - foldPosition) / foldWidth;
            foldIntensity = Math.max(0, Math.min(1, foldIntensity));
            const smoothFold = foldIntensity * foldIntensity * (3 - 2 * foldIntensity);
            const angle = smoothFold * foldAngle;
            const perpendicular = new THREE.Vector2(-foldLine.y, foldLine.x);
            const localX = vertexPos2D.dot(perpendicular);
            const alongFoldLine = vertexPos2D.dot(foldLine);
            const distanceAlongFold = alongFoldLine - foldPosition;
            const radius = foldWidth;
            const theta = (distanceAlongFold / radius) * angle;
            const foldCenter = foldLine.clone().multiplyScalar(foldPosition);
            const newY = radius * (1 - Math.cos(theta));
            const newDistAlongFold = radius * Math.sin(theta);
            const newAlongFold = foldPosition + newDistAlongFold;
            const newPos2D = perpendicular.clone().multiplyScalar(localX)
                .add(foldLine.clone().multiplyScalar(newAlongFold));

            vertex.x = newPos2D.x;
            vertex.y = newY;
            vertex.z = newPos2D.y;
            positions.setXYZ(i, vertex.x, vertex.y, vertex.z);
        }

        positions.needsUpdate = true;
        meshRef.current.geometry.computeVertexNormals();
    });

    // Custom depth material for shadows
    const customDepthMaterial = useMemo(() => {
        if (!texture) return undefined;

        const depthMat = new THREE.MeshDepthMaterial({
            depthPacking: THREE.RGBADepthPacking,
            alphaTest: backAlphaTest,
            alphaMap: texture,
        });

        depthMat.onBeforeCompile = (shader) => {
            shader.fragmentShader = shader.fragmentShader.replace(
                '#include <alphamap_fragment>',
                `
                #ifdef USE_ALPHAMAP
                    diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).a;
                #endif
                `
            );
        };

        return depthMat;
    }, [texture, backAlphaTest]);

    const customDistanceMaterial = useMemo(() => {
        if (!texture) return undefined;

        const distMat = new THREE.MeshDistanceMaterial({
            alphaTest: backAlphaTest,
            alphaMap: texture,
        });

        distMat.onBeforeCompile = (shader) => {
            shader.fragmentShader = shader.fragmentShader.replace(
                '#include <alphamap_fragment>',
                `
                #ifdef USE_ALPHAMAP
                    diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).a;
                #endif
                `
            );
        };

        return distMat;
    }, [texture, backAlphaTest]);

    if (!texture) {
        return null;
    }

    return (
        <mesh
            ref={meshRef}
            geometry={geometry}
            castShadow
            receiveShadow
            customDepthMaterial={customDepthMaterial}
            customDistanceMaterial={customDistanceMaterial}
        >
            <meshStandardMaterial
                ref={frontMaterialRef}
                map={texture}
                side={THREE.FrontSide}
                transparent={true}
                alphaTest={backAlphaTest}
                roughness={0.8}
                metalness={0.1}
                emissive={new THREE.Color(highlightIntensity * 0.3, highlightIntensity * 0.3, highlightIntensity * 0.3)}
                opacity={opacity}
            />
            <meshStandardMaterial
                attach="material-1"
                ref={backMaterialRef}
                side={THREE.BackSide}
                transparent={true}
                alphaTest={backAlphaTest}
                roughness={0.8}
                metalness={0.1}
                onBeforeCompile={onBeforeCompileBack}
            />
        </mesh>
    );
};









