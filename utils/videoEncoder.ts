import { FFmpeg } from '@ffmpeg/ffmpeg';
import { fetchFile, toBlobURL } from '@ffmpeg/util';

export class VideoEncoder {
    private ffmpeg: FFmpeg | null = null;
    private loaded = false;

    /**
     * Downscale an image to reduce memory usage
     */
    private async downscaleImage(dataUrl: string, maxDimension: number = 720): Promise<string> {
        return new Promise((resolve, reject) => {
            const img = new Image();
            img.onload = () => {
                // Calculate new dimensions
                let width = img.width;
                let height = img.height;
                
                if (width <= maxDimension && height <= maxDimension) {
                    // No downscaling needed
                    resolve(dataUrl);
                    return;
                }
                
                // Scale down to fit within maxDimension
                if (width > height) {
                    if (width > maxDimension) {
                        height = Math.round((height * maxDimension) / width);
                        width = maxDimension;
                    }
                } else {
                    if (height > maxDimension) {
                        width = Math.round((width * maxDimension) / height);
                        height = maxDimension;
                    }
                }
                
                // Create canvas and downscale
                const canvas = document.createElement('canvas');
                canvas.width = width;
                canvas.height = height;
                const ctx = canvas.getContext('2d');
                
                if (!ctx) {
                    reject(new Error('Failed to get canvas context'));
                    return;
                }
                
                // Use high-quality downscaling
                ctx.imageSmoothingEnabled = true;
                ctx.imageSmoothingQuality = 'high';
                ctx.drawImage(img, 0, 0, width, height);
                
                // Convert back to PNG data URL
                const downscaledDataUrl = canvas.toDataURL('image/png');
                console.log(`Downscaled ${img.width}x${img.height} → ${width}x${height}`);
                resolve(downscaledDataUrl);
            };
            img.onerror = () => reject(new Error('Failed to load image for downscaling'));
            img.src = dataUrl;
        });
    }

    /**
     * Load FFmpeg WebAssembly
     */
    async load(onProgress?: (progress: number) => void): Promise<void> {
        if (this.loaded) return;

        this.ffmpeg = new FFmpeg();
        
        // Store FFmpeg logs for debugging
        const ffmpegLogs: string[] = [];
        
        // Set up progress logging
        this.ffmpeg.on('log', ({ type, message }) => {
            console.log(`[FFmpeg ${type}]`, message);
            ffmpegLogs.push(`[${type}] ${message}`);
            
            // Store logs on the instance for access later
            (this.ffmpeg as any)._logs = ffmpegLogs;
        });

        this.ffmpeg.on('progress', ({ progress }) => {
            if (onProgress) {
                onProgress(Math.round(progress * 100));
            }
        });

        console.log('Starting FFmpeg load...');
        
        // Load FFmpeg WebAssembly files from CDN with CORS support
        const baseURL = 'https://unpkg.com/@ffmpeg/core@0.12.6/dist/esm';
        
        // Create a timeout promise
        const timeoutPromise = new Promise<never>((_, reject) => {
            setTimeout(() => reject(new Error('FFmpeg load timeout after 30 seconds')), 30000);
        });
        
        try {
            console.log('Downloading FFmpeg files from CDN...');
            
            // Race the load against the timeout
            await Promise.race([
                (async () => {
                    try {
                        console.log('Trying toBlobURL method...');
                        const coreURL = await toBlobURL(`${baseURL}/ffmpeg-core.js`, 'text/javascript');
                        console.log('Core JS loaded');
                        const wasmURL = await toBlobURL(`${baseURL}/ffmpeg-core.wasm`, 'application/wasm');
                        console.log('WASM loaded');
                        const workerURL = await toBlobURL(`${baseURL}/ffmpeg-core.worker.js`, 'text/javascript');
                        console.log('Worker loaded');
                        
                        console.log('Initializing FFmpeg...');
                        await this.ffmpeg!.load({
                            coreURL,
                            wasmURL,
                            workerURL,
                        });
                    } catch (blobError) {
                        console.error('toBlobURL method failed, trying direct URLs...', blobError);
                        // Fallback: try loading directly without toBlobURL
                        console.log('Trying direct URL method...');
                        await this.ffmpeg!.load({
                            coreURL: `${baseURL}/ffmpeg-core.js`,
                            wasmURL: `${baseURL}/ffmpeg-core.wasm`,
                            workerURL: `${baseURL}/ffmpeg-core.worker.js`,
                        });
                    }
                })(),
                timeoutPromise
            ]);
            
            this.loaded = true;
            console.log('✅ FFmpeg loaded successfully');
        } catch (error) {
            console.error('❌ Failed to load FFmpeg:', error);
            throw new Error(`Failed to load FFmpeg: ${error instanceof Error ? error.message : String(error)}`);
        }
    }

    /**
     * Convert PNG data URLs to WebM video with alpha channel
     */
    async convertToWebM(
        frameDataUrls: string[],
        fps: number,
        outputFilename: string = 'output.webm',
        onProgress?: (status: string) => void
    ): Promise<Blob> {
        if (!this.ffmpeg || !this.loaded) {
            throw new Error('FFmpeg not loaded. Call load() first.');
        }

        try {
            onProgress?.('Downscaling frames to reduce memory usage...');
            
            // Downscale frames to 720p max to avoid memory issues
            const downscaledFrames: string[] = [];
            for (let i = 0; i < frameDataUrls.length; i++) {
                try {
                    const downscaled = await this.downscaleImage(frameDataUrls[i], 720);
                    downscaledFrames.push(downscaled);
                    
                    if (i % 5 === 0 || i === frameDataUrls.length - 1) {
                        onProgress?.(`Downscaling frame ${i + 1}/${frameDataUrls.length}...`);
                    }
                } catch (error) {
                    console.error(`Error downscaling frame ${i}:`, error);
                    throw new Error(`Failed to downscale frame ${i}: ${error}`);
                }
            }
            
            console.log(`Downscaled ${frameDataUrls.length} frames to max 720px`);
            
            onProgress?.('Writing frames to virtual filesystem...');

            // Write each downscaled frame to FFmpeg's virtual filesystem
            let totalSize = 0;
            for (let i = 0; i < downscaledFrames.length; i++) {
                const filename = `frame_${String(i).padStart(4, '0')}.png`;
                
                try {
                    // Fetch and write the file
                    const data = await fetchFile(downscaledFrames[i]);
                    
                    // Validate data size
                    if (!data || data.byteLength === 0) {
                        throw new Error(`Empty data for frame ${i}`);
                    }
                    
                    totalSize += data.byteLength;
                    console.log(`Writing frame ${i}: ${Math.round(data.byteLength / 1024)}KB (total: ${Math.round(totalSize / 1024 / 1024)}MB)`);
                    await this.ffmpeg.writeFile(filename, data);
                    
                    if (i % 10 === 0 || i === downscaledFrames.length - 1) {
                        onProgress?.(`Writing frame ${i + 1}/${downscaledFrames.length}... (${Math.round(totalSize / 1024 / 1024)}MB)`);
                    }
                } catch (error) {
                    console.error(`Error writing frame ${i}:`, error);
                    throw new Error(`Failed to write frame ${i}: ${error}`);
                }
            }
            
            console.log(`Total frames written: ${downscaledFrames.length}, Total size: ${Math.round(totalSize / 1024 / 1024)}MB`);

            // Try VP9 first for better alpha support, fallback to VP8 if not available
            let encodingSuccess = false;
            let lastError: Error | null = null;

            // Try VP9 (better alpha support)
            try {
                onProgress?.('Encoding video with VP9 codec + alpha...');
                console.log(`Attempting VP9 encoding at ${fps} FPS...`);
                
                const vp9Command = [
                    '-framerate', fps.toString(),    // Input framerate
                    '-i', 'frame_%04d.png',
                    '-c:v', 'libvpx-vp9',           // VP9 codec for better alpha support
                    '-pix_fmt', 'yuva420p',          // Pixel format with alpha
                    '-auto-alt-ref', '0',            // Disable alt reference frames (required for alpha)
                    '-lag-in-frames', '0',           // Disable lookahead (reduces memory)
                    '-b:v', '500k',                  // Much lower bitrate to reduce memory
                    '-crf', '40',                    // Constant rate factor (lower quality, less memory)
                    '-threads', '1',                 // Single thread (reduce memory usage)
                    '-tile-columns', '0',            // No tiling (reduce memory)
                    '-frame-parallel', '0',          // No frame parallelism (reduce memory)
                    '-static-thresh', '0',           // Disable static threshold
                    '-max-intra-rate', '300',        // Limit intra refresh rate
                    '-quality', 'realtime',          // Realtime quality mode
                    '-speed', '8',                   // Fastest speed
                    '-cpu-used', '8',                // Fastest encoding (0-8, higher = faster)
                    '-row-mt', '0',                  // Disable row multithreading
                    '-g', '9999',                    // Infrequent keyframes (reduces memory)
                    '-r', fps.toString(),            // Output framerate (explicit)
                    outputFilename
                ];
                console.log('VP9 Command:', vp9Command.join(' '));
                
                await this.ffmpeg.exec(vp9Command);
                
                // Check if file was created
                const files = await this.ffmpeg.listDir('/');
                console.log('Files after VP9 encoding:', files.map(f => f.name));
                const outputFile = files.find(f => f.name === outputFilename);
                if (!outputFile || outputFile.isDir) {
                    throw new Error(`Output file ${outputFilename} not found after encoding`);
                }
                
                encodingSuccess = true;
                console.log(`✅ VP9 encoding completed successfully at ${fps} FPS`);
            } catch (vp9Error) {
                console.warn('VP9 encoding failed, falling back to VP8:', vp9Error);
                lastError = vp9Error instanceof Error ? vp9Error : new Error(String(vp9Error));
                
                // Try VP8 as fallback (still supports alpha)
                try {
                    onProgress?.('VP9 failed, trying VP8 codec with alpha...');
                    console.log(`Attempting VP8 encoding at ${fps} FPS...`);
                    
                    const vp8Command = [
                        '-framerate', fps.toString(),    // Input framerate
                        '-i', 'frame_%04d.png',
                        '-c:v', 'libvpx',               // VP8 codec (fallback)
                        '-pix_fmt', 'yuva420p',          // Pixel format with alpha
                        '-auto-alt-ref', '0',            // REQUIRED: Disable auto-alt-ref for alpha support
                        '-b:v', '500k',                  // Much lower bitrate to reduce memory
                        '-minrate', '500k',              // Min bitrate
                        '-maxrate', '500k',              // Max bitrate (constant bitrate mode)
                        '-bufsize', '1000k',             // Buffer size
                        '-quality', 'realtime',          // Quality mode (realtime for WASM)
                        '-cpu-used', '16',               // Fastest encoding (0-16, higher = faster)
                        '-lag-in-frames', '0',           // No lookahead (reduces memory)
                        '-threads', '1',                 // Single thread (reduce memory)
                        '-slices', '1',                  // Single slice (reduce memory)
                        '-g', '9999',                    // Infrequent keyframes (reduces memory)
                        '-r', fps.toString(),            // Output framerate (explicit)
                        outputFilename
                    ];
                    console.log('VP8 Command:', vp8Command.join(' '));
                    
                    await this.ffmpeg.exec(vp8Command);
                    
                    // Check if file was created
                    const files = await this.ffmpeg.listDir('/');
                    console.log('Files after VP8 encoding:', files.map(f => f.name));
                    const outputFile = files.find(f => f.name === outputFilename);
                    if (!outputFile || outputFile.isDir) {
                        throw new Error(`Output file ${outputFilename} not found after encoding`);
                    }
                    
                    encodingSuccess = true;
                    console.log(`✅ VP8 encoding completed successfully at ${fps} FPS`);
                } catch (vp8Error) {
                    console.error('VP8 encoding also failed:', vp8Error);
                    lastError = vp8Error instanceof Error ? vp8Error : new Error(String(vp8Error));
                }
            }

            if (!encodingSuccess) {
                throw new Error(`FFmpeg encoding failed with both VP9 and VP8: ${lastError?.message || 'Unknown error'}`);
            }

            onProgress?.('Reading output file...');

            // List files to confirm output exists
            const allFiles = await this.ffmpeg.listDir('/');
            console.log('All files before reading output:', allFiles.map(f => `${f.name} (${f.isDir ? 'dir' : 'file'})`));
            
            // Read the output file
            console.log(`Reading output file: ${outputFilename}`);
            const data = await this.ffmpeg.readFile(outputFilename);
            
            console.log('Data read from FFmpeg:', {
                type: typeof data,
                isUint8Array: data instanceof Uint8Array,
                length: data instanceof Uint8Array ? data.byteLength : (typeof data === 'string' ? data.length : 0),
                constructor: data ? data.constructor.name : 'null'
            });
            
            // Check if data is valid
            if (!data) {
                // Print FFmpeg logs for debugging
                const logs = (this.ffmpeg as any)._logs || [];
                console.error('FFmpeg logs:', logs.slice(-20)); // Last 20 logs
                throw new Error('FFmpeg output file could not be read - encoding may have failed');
            }
            
            if (!(data instanceof Uint8Array)) {
                throw new Error(`FFmpeg output is not a Uint8Array (got ${typeof data})`);
            }
            
            if (data.byteLength === 0) {
                // Print FFmpeg logs for debugging
                const logs = (this.ffmpeg as any)._logs || [];
                console.error('FFmpeg logs (last 20):', logs.slice(-20));
                throw new Error('Output file is empty - encoding may have failed. Check FFmpeg logs above.');
            }
            
            console.log(`✅ Video created: ${Math.round(data.byteLength / 1024)} KB`);
            
            onProgress?.('Cleaning up...');

            // Clean up virtual filesystem
            for (let i = 0; i < frameDataUrls.length; i++) {
                const filename = `frame_${String(i).padStart(4, '0')}.png`;
                try {
                    await this.ffmpeg.deleteFile(filename);
                } catch (e) {
                    // Ignore deletion errors
                }
            }
            
            try {
                await this.ffmpeg.deleteFile(outputFilename);
            } catch (e) {
                // Ignore deletion errors
            }

            onProgress?.('Complete!');

            // Convert Uint8Array to Blob (force type to avoid linter issue)
            return new Blob([data as unknown as BlobPart], { type: 'video/webm' });
        } catch (error) {
            console.error('Video encoding error:', error);
            
            // Try to clean up on error
            try {
                const files = await this.ffmpeg.listDir('/');
                console.log('Files in FFmpeg filesystem:', files);
            } catch (e) {
                // Ignore
            }
            
            throw error;
        }
    }

    /**
     * Download the video blob
     */
    downloadVideo(blob: Blob, filename: string): void {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }
}

