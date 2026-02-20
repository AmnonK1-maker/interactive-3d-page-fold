/**
 * PNG Sequence Processor
 * Handles loading, rendering, and exporting PNG sequences with alpha channel
 */

import JSZip from 'jszip';

export interface SequenceFrame {
    image: HTMLImageElement;
    dataUrl: string;
    index: number;
    filename: string;
}

/**
 * Load PNG sequence from file input
 */
export async function loadPNGSequence(files: FileList): Promise<SequenceFrame[]> {
    const fileArray = Array.from(files);
    
    // Sort files by name to maintain sequence order
    fileArray.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
    
    const frames: SequenceFrame[] = [];
    
    for (let i = 0; i < fileArray.length; i++) {
        const file = fileArray[i];
        if (!file.type.startsWith('image/')) continue;
        
        const frame = await loadFrame(file, i);
        frames.push(frame);
    }
    
    return frames;
}

/**
 * Load a single frame
 */
async function loadFrame(file: File, index: number): Promise<SequenceFrame> {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        
        reader.onload = (e) => {
            const img = new Image();
            img.onload = () => {
                resolve({
                    image: img,
                    dataUrl: e.target!.result as string,
                    index,
                    filename: file.name
                });
            };
            img.onerror = reject;
            img.src = e.target!.result as string;
        };
        
        reader.onerror = reject;
        reader.readAsDataURL(file);
    });
}

/**
 * Capture a frame from a canvas with alpha channel
 * @param canvas - The canvas element to capture
 * @param format - Output format (png or webp, both support alpha)
 * @returns Promise with data URL
 */
export function captureFrame(canvas: HTMLCanvasElement, format: 'png' | 'webp' = 'png'): Promise<string> {
    return new Promise((resolve, reject) => {
        try {
            const mimeType = format === 'png' ? 'image/png' : 'image/webp';
            // Quality 1.0 ensures best quality, alpha is automatically preserved in PNG/WebP
            const dataUrl = canvas.toDataURL(mimeType, 1.0);
            resolve(dataUrl);
        } catch (error) {
            reject(error);
        }
    });
}

/**
 * Download a data URL as a file
 */
export function downloadDataUrl(dataUrl: string, filename: string): void {
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

/**
 * Download multiple frames as a ZIP file (requires JSZip)
 */
export async function downloadSequenceAsZip(
    dataUrls: string[],
    filenamePrefix: string = 'frame',
    format: 'png' | 'webp' = 'png'
): Promise<void> {
    try {
        const zip = new JSZip();
        
        // Add files directly to zip root (not in a folder)
        for (let i = 0; i < dataUrls.length; i++) {
            const paddedIndex = String(i).padStart(4, '0');
            const filename = `${filenamePrefix}_${paddedIndex}.${format}`;
            
            // Convert data URL to blob
            const base64Data = dataUrls[i].split(',')[1];
            if (!base64Data) {
                console.warn(`Skipping frame ${i}: invalid data URL`);
                continue;
            }
            
            zip.file(filename, base64Data, { base64: true });
        }
        
        console.log('Generating ZIP file...');
        const blob = await zip.generateAsync({ 
            type: 'blob',
            compression: 'DEFLATE',
            compressionOptions: {
                level: 6
            }
        });
        
        const url = URL.createObjectURL(blob);
        
        // Create download link
        const link = document.createElement('a');
        link.href = url;
        link.download = 'sequence.zip';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        
        // Cleanup
        setTimeout(() => URL.revokeObjectURL(url), 100);
        
        console.log('ZIP download complete!');
    } catch (error) {
        console.error('Error creating ZIP:', error);
        throw error;
    }
}

/**
 * Create video from sequence using MediaRecorder
 */
export class VideoRecorder {
    private mediaRecorder: MediaRecorder | null = null;
    private chunks: Blob[] = [];
    private stream: MediaStream | null = null;
    
    constructor(
        private canvas: HTMLCanvasElement,
        private fps: number = 30,
        private videoBitrate: number = 5000000 // 5 Mbps
    ) {}
    
    /**
     * Start recording
     */
    start(): void {
        // Get canvas stream with alpha support
        this.stream = this.canvas.captureStream(this.fps);
        
        // Try VP9 with alpha support first, then VP8, then fallback
        const codecOptions = [
            'video/webm;codecs=vp9',
            'video/webm;codecs=vp8',
            'video/webm'
        ];
        
        let selectedMimeType = codecOptions[0];
        for (const mimeType of codecOptions) {
            if (MediaRecorder.isTypeSupported(mimeType)) {
                selectedMimeType = mimeType;
                break;
            }
        }
        
        const options: MediaRecorderOptions = {
            mimeType: selectedMimeType,
            videoBitsPerSecond: this.videoBitrate
        };
        
        this.mediaRecorder = new MediaRecorder(this.stream, options);
        this.chunks = [];
        
        this.mediaRecorder.ondataavailable = (e) => {
            if (e.data.size > 0) {
                this.chunks.push(e.data);
            }
        };
        
        this.mediaRecorder.start();
        
        console.log(`Recording started with ${selectedMimeType} (supports alpha)`);
    }
    
    /**
     * Stop recording and download video
     */
    async stop(filename: string = 'sequence.webm'): Promise<void> {
        return new Promise((resolve, reject) => {
            if (!this.mediaRecorder) {
                reject(new Error('Recorder not started'));
                return;
            }
            
            this.mediaRecorder.onstop = () => {
                const blob = new Blob(this.chunks, { type: 'video/webm' });
                const url = URL.createObjectURL(blob);
                
                downloadDataUrl(url, filename);
                
                // Cleanup
                setTimeout(() => URL.revokeObjectURL(url), 100);
                
                // Stop all tracks
                if (this.stream) {
                    this.stream.getTracks().forEach(track => track.stop());
                }
                
                resolve();
            };
            
            this.mediaRecorder.onerror = (e) => {
                reject(e);
            };
            
            this.mediaRecorder.stop();
        });
    }
}

/**
 * Render sequence with progress callback
 */
export interface RenderProgress {
    current: number;
    total: number;
    percentage: number;
    frame?: string; // Current frame data URL
}

export type RenderProgressCallback = (progress: RenderProgress) => void;

/**
 * Helper to create padded frame numbers
 */
export function padFrameNumber(frame: number, totalFrames: number): string {
    const digits = String(totalFrames).length;
    return String(frame).padStart(digits, '0');
}

