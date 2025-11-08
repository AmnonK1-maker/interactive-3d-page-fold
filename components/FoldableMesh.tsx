import React, { useRef, useMemo, useEffect } from 'react';
import * as THREE from 'three';
import { useFrame, useLoader, useThree } from '@react-three/fiber';

interface FoldableMeshProps {
    textureUrl: string | null;
    backTextureUrl: string | null;
    backColor: string;
    backAlphaTest: number;
    foldAngle: number;
    foldPosition: number;
    foldWidth: number;
    foldDirection: number; // The angle of the fold line
    opacity: number;
    showWireframe: boolean;
}

const SEGMENTS = 128;

export const FoldableMesh: React.FC<FoldableMeshProps> = ({ textureUrl, backTextureUrl, backColor, backAlphaTest, foldAngle, foldPosition, foldWidth, foldDirection, opacity, showWireframe }) => {
    const meshRef = useRef<THREE.Mesh>(null!);
    const backMaterialRef = useRef<THREE.MeshStandardMaterial>(null!);
    
    const texture = useLoader(THREE.TextureLoader, textureUrl || '');
    const { gl } = useThree();

    useEffect(() => {
        if (texture) {
            texture.wrapS = THREE.ClampToEdgeWrapping;
            texture.wrapT = THREE.ClampToEdgeWrapping;
            texture.colorSpace = THREE.SRGBColorSpace;
            texture.needsUpdate = true;
        }
    }, [texture]);

    useEffect(() => {
        if (!backMaterialRef.current) return;
        
        if (backTextureUrl) {
            const loader = new THREE.TextureLoader();
            loader.load(backTextureUrl, (loadedTexture) => {
                loadedTexture.wrapS = THREE.ClampToEdgeWrapping;
                loadedTexture.wrapT = THREE.ClampToEdgeWrapping;
                loadedTexture.colorSpace = THREE.SRGBColorSpace;
                
                if (backMaterialRef.current) {
                    backMaterialRef.current.map = loadedTexture;
                    backMaterialRef.current.color.setHex(0xffffff);
                    backMaterialRef.current.needsUpdate = true;
                }
                gl.render(gl.scene, gl.camera);
            });
        } else {
            backMaterialRef.current.map = null;
            backMaterialRef.current.color.set(backColor);
            backMaterialRef.current.needsUpdate = true;
        }
    }, [backTextureUrl, backColor, gl]);

    const [geometry, originalPositions] = useMemo(() => {
        const page_width = 5;
        let page_height = 5;

        if (texture && texture.image) {
            const aspect = texture.image.naturalWidth / texture.image.naturalHeight;
            page_height = page_width / aspect;
        }

        const geom = new THREE.PlaneGeometry(page_width, page_height, SEGMENTS, SEGMENTS);
        const positions = geom.attributes.position.array.slice();

        return [geom, positions as Float32Array];
    }, [texture]);
    
    useFrame(() => {
        if (!geometry) return;

        const positions = geometry.attributes.position as THREE.BufferAttribute;
        const foldR = foldWidth / 2;

        const sign = Math.sign(foldAngle);
        const absAngle = Math.abs(foldAngle);
        const arcLength = foldR * absAngle;

        const cosTheta = Math.cos(foldDirection);
        const sinTheta = Math.sin(foldDirection);

        for (let i = 0; i < positions.count; i++) {
            const x_orig = originalPositions[i * 3];
            const y_orig = originalPositions[i * 3 + 1];
            const z_orig = originalPositions[i * 3 + 2];

            const x_rot = x_orig * cosTheta + y_orig * sinTheta;
            const y_rot = -x_orig * sinTheta + y_orig * cosTheta;

            const dx = x_rot - foldPosition;

            let x_rot_deformed = x_rot;
            let z_deformed = z_orig;

            if (dx > 0) {
                 if (dx <= arcLength) {
                    const alpha = dx / foldR;
                    x_rot_deformed = foldPosition + foldR * Math.sin(alpha);
                    z_deformed = -sign * foldR * (1 - Math.cos(alpha));
                } else {
                    const tangentPointX = foldPosition + foldR * Math.sin(absAngle);
                    const tangentPointZ = -sign * foldR * (1 - Math.cos(absAngle));
                    
                    const d_tangent = dx - arcLength;
                    
                    x_rot_deformed = tangentPointX + d_tangent * Math.cos(foldAngle);
                    z_deformed = tangentPointZ + d_tangent * Math.sin(foldAngle);
                }
            }
            
            const final_x = x_rot_deformed * cosTheta - y_rot * sinTheta;
            const final_y = x_rot_deformed * sinTheta + y_rot * cosTheta;
            
            positions.setXYZ(i, final_x, final_y, z_deformed);
        }
        
        positions.needsUpdate = true;
        geometry.computeVertexNormals();
    });

    if (!textureUrl) {
        return null;
    }
    
    return (
        <group rotation={[-Math.PI / 2, 0, 0]}>
            <mesh
                ref={meshRef}
                geometry={geometry}
            >
                <meshStandardMaterial 
                    map={texture}
                    side={THREE.FrontSide} 
                    metalness={0.1}
                    roughness={0.8}
                    transparent={true}
                    opacity={opacity}
                />
            </mesh>
            <mesh geometry={geometry}>
                <meshStandardMaterial
                    ref={backMaterialRef}
                    color={backColor}
                    side={THREE.BackSide}
                    metalness={0.2}
                    roughness={0.5}
                    transparent={opacity < 1.0}
                    opacity={opacity}
                    alphaMap={texture}
                    alphaTest={backAlphaTest}
                    depthWrite={true}
                />
            </mesh>
             {showWireframe && (
                <mesh geometry={geometry}>
                    <meshBasicMaterial wireframe color="#00FFFF" />
                </mesh>
            )}
        </group>
    );
};
