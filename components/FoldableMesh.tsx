import React, { useRef, useMemo, useEffect } from 'react';
import * as THREE from 'three';
import { useFrame, useLoader, useThree } from '@react-three/fiber';

interface FoldableMeshProps {
    textureUrl: string | null;
    backColor: string;
    useBackTexture: boolean;
    backAlphaTest: number;
    foldAngle: number;
    foldPosition: number;
    foldWidth: number;
    foldDirection: number; // The angle of the fold line
    opacity: number;
    showWireframe: boolean;
    highlightIntensity: number;
    lightDirection: number;
    shadowDarkness: number;
}

const SEGMENTS = 128;

export const FoldableMesh: React.FC<FoldableMeshProps> = ({ textureUrl, backColor, useBackTexture, backAlphaTest, foldAngle, foldPosition, foldWidth, foldDirection, opacity, showWireframe, highlightIntensity, lightDirection, shadowDarkness }) => {
    const meshRef = useRef<THREE.Mesh>(null!);
    const backMaterialRef = useRef<THREE.MeshStandardMaterial>(null!);
    const frontMaterialRef = useRef<THREE.MeshStandardMaterial>(null!);
    
    const texture = useLoader(THREE.TextureLoader, textureUrl || '');
    const { gl } = useThree();

    useEffect(() => {
        if (texture) {
            texture.wrapS = THREE.ClampToEdgeWrapping;
            texture.wrapT = THREE.ClampToEdgeWrapping;
            texture.colorSpace = THREE.SRGBColorSpace;
            
            // Enable better filtering for smoother alpha edges
            texture.minFilter = THREE.LinearMipMapLinearFilter;
            texture.magFilter = THREE.LinearFilter;
            texture.anisotropy = gl.capabilities.getMaxAnisotropy();
            texture.generateMipmaps = true;
            
            texture.needsUpdate = true;
        }
    }, [texture, gl]);

    useEffect(() => {
        if (!backMaterialRef.current) return;
        
        // Update back material based on mode
        if (useBackTexture) {
            // Use texture with color tint - texture has its own alpha
            backMaterialRef.current.map = texture;
            backMaterialRef.current.alphaMap = null;
            backMaterialRef.current.color.set(backColor);
            // Remove any custom shader modifications
            delete (backMaterialRef.current as any).userData.solidFillMode;
        } else {
            // Use solid color with texture's alpha
            backMaterialRef.current.map = null;
            backMaterialRef.current.alphaMap = texture;
            backMaterialRef.current.color.set(backColor);
            // Mark that we need to read from alpha channel, not RGB
            (backMaterialRef.current as any).userData.solidFillMode = true;
        }
        backMaterialRef.current.needsUpdate = true;
    }, [backColor, useBackTexture, texture]);

    // Update back material specular properties based on highlight intensity
    useEffect(() => {
        if (!backMaterialRef.current) return;
        
        // Highlight slider controls the specular shine
        // Higher highlight = lower roughness (shinier) and higher metalness
        const roughness = 1.0 - (highlightIntensity * 0.8); // 1.0 (matte) to 0.2 (shiny)
        const metalness = 0.1 + (highlightIntensity * 0.4); // 0.1 to 0.5
        
        backMaterialRef.current.roughness = roughness;
        backMaterialRef.current.metalness = metalness;
        backMaterialRef.current.needsUpdate = true;
    }, [highlightIntensity]);

    // Create custom depth materials that respect alpha for shadows
    const customDepthMaterial = useMemo(() => {
        if (!texture) return undefined;
        
        // Clone the texture for depth material with same filtering
        const depthTexture = texture.clone();
        depthTexture.needsUpdate = true;
        
        const depthMat = new THREE.MeshDepthMaterial({
            depthPacking: THREE.RGBADepthPacking,
            alphaMap: depthTexture,
            alphaTest: backAlphaTest,
        });
        
        // Modify shader to read from alpha channel instead of RGB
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
        
        // Clone the texture for distance material with same filtering
        const distTexture = texture.clone();
        distTexture.needsUpdate = true;
        
        const distMat = new THREE.MeshDistanceMaterial({
            alphaMap: distTexture,
            alphaTest: backAlphaTest,
        });
        
        // Modify shader to read from alpha channel instead of RGB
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
    
    // Update material to control shadow darkness/opacity
    useEffect(() => {
        if (frontMaterialRef.current) {
            // Control how dark shadows appear on the front material
            // Lower shadowDarkness = lighter shadows, higher = darker shadows
            frontMaterialRef.current.shadowSide = THREE.FrontSide;
        }
        if (backMaterialRef.current) {
            backMaterialRef.current.shadowSide = THREE.BackSide;
        }
    }, [shadowDarkness]);

    return (
        <group rotation={[-Math.PI / 2, 0, 0]}>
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
                    metalness={0.1}
                    roughness={0.8}
                    transparent={true}
                    opacity={opacity}
                    vertexColors={false}
                />
            </mesh>
            <mesh 
                geometry={geometry}
                castShadow
                receiveShadow
                customDepthMaterial={customDepthMaterial}
                customDistanceMaterial={customDistanceMaterial}
            >
                <meshStandardMaterial
                    ref={backMaterialRef}
                    map={useBackTexture ? texture : null}
                    alphaMap={useBackTexture ? undefined : texture}
                    color={backColor}
                    side={THREE.BackSide}
                    metalness={0.1}
                    roughness={1.0}
                    transparent={true}
                    opacity={opacity}
                    alphaTest={backAlphaTest}
                    depthWrite={true}
                    vertexColors={false}
                    onBeforeCompile={(shader) => {
                        // When in solid fill mode, read alpha from texture's alpha channel instead of RGB
                        if (!useBackTexture) {
                            shader.fragmentShader = shader.fragmentShader.replace(
                                '#include <alphamap_fragment>',
                                `
                                #ifdef USE_ALPHAMAP
                                    diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).a;
                                #endif
                                `
                            );
                        }
                    }}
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
