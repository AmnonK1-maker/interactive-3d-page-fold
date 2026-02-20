/**
 * Simple Perlin-like noise implementation for smooth, natural animations
 */

class NoiseGenerator {
    private permutation: number[];

    constructor(seed: number = 0) {
        // Create permutation table based on seed
        this.permutation = [];
        for (let i = 0; i < 256; i++) {
            this.permutation[i] = i;
        }
        
        // Shuffle based on seed
        let random = this.seededRandom(seed);
        for (let i = 255; i > 0; i--) {
            const j = Math.floor(random() * (i + 1));
            [this.permutation[i], this.permutation[j]] = [this.permutation[j], this.permutation[i]];
        }
        
        // Duplicate for wrapping
        this.permutation = [...this.permutation, ...this.permutation];
    }

    private seededRandom(seed: number): () => number {
        return () => {
            seed = (seed * 9301 + 49297) % 233280;
            return seed / 233280;
        };
    }

    private fade(t: number): number {
        return t * t * t * (t * (t * 6 - 15) + 10);
    }

    private lerp(a: number, b: number, t: number): number {
        return a + t * (b - a);
    }

    private grad(hash: number, x: number): number {
        return (hash & 1) === 0 ? x : -x;
    }

    /**
     * 1D Perlin noise
     * @param x - Input position
     * @returns Noise value between -1 and 1
     */
    public noise1D(x: number): number {
        const X = Math.floor(x) & 255;
        x -= Math.floor(x);
        const u = this.fade(x);
        
        const a = this.permutation[X];
        const b = this.permutation[X + 1];
        
        return this.lerp(
            this.grad(this.permutation[a], x),
            this.grad(this.permutation[b], x - 1),
            u
        );
    }

    /**
     * Octave noise - combines multiple frequencies for more natural look
     * @param x - Input position
     * @param octaves - Number of noise layers (default: 3)
     * @param persistence - Amplitude decay per octave (default: 0.5)
     * @returns Noise value between approximately -1 and 1
     */
    public octaveNoise(x: number, octaves: number = 3, persistence: number = 0.5): number {
        let total = 0;
        let frequency = 1;
        let amplitude = 1;
        let maxValue = 0;

        for (let i = 0; i < octaves; i++) {
            total += this.noise1D(x * frequency) * amplitude;
            maxValue += amplitude;
            amplitude *= persistence;
            frequency *= 2;
        }

        return total / maxValue;
    }
}

/**
 * Creates a smooth envelope for seamless looping
 * @param t - Time normalized to 0-1
 * @param fadePercent - Percentage of time to fade in/out (0-0.5)
 * @returns Envelope value between 0 and 1
 */
export function smoothEnvelope(t: number, fadePercent: number = 0.15): number {
    if (t < fadePercent) {
        // Fade in using smoothstep
        const x = t / fadePercent;
        return x * x * (3 - 2 * x);
    } else if (t > 1 - fadePercent) {
        // Fade out using smoothstep
        const x = (1 - t) / fadePercent;
        return x * x * (3 - 2 * x);
    }
    return 1;
}

/**
 * Wind animation controller
 */
export class WindAnimation {
    private positionNoise: NoiseGenerator;
    private directionNoise: NoiseGenerator;
    private startTime: number;
    private duration: number;
    
    public speed: number;
    public amplitude: number;
    public positionAmplitude: number;
    public directionAmplitude: number;

    constructor(
        duration: number = 10,
        speed: number = 1,
        amplitude: number = 1,
        seed: number = Date.now()
    ) {
        this.positionNoise = new NoiseGenerator(seed);
        this.directionNoise = new NoiseGenerator(seed + 1000);
        this.startTime = performance.now() / 1000;
        this.duration = duration;
        this.speed = speed;
        this.amplitude = amplitude;
        this.positionAmplitude = 0.05; // Reduced from 0.1 - How much position changes
        this.directionAmplitude = 8; // Reduced from 15 - How much direction changes (degrees)
    }

    /**
     * Get current wind offset values
     * @param currentTime - Current time in seconds (absolute time from start)
     * @returns Object with position and direction offsets
     */
    public getWindOffset(currentTime: number): { position: number; direction: number } {
        // Normalize time to 0-1 range within loop duration
        const t = (currentTime % this.duration) / this.duration;
        const envelope = smoothEnvelope(t, 0.15);

        // Use normalized time for noise input to ensure consistency
        const noiseInput = (currentTime % this.duration) * this.speed * 0.5;
        
        const positionOffset = this.positionNoise.octaveNoise(noiseInput, 3, 0.5) 
            * this.positionAmplitude 
            * this.amplitude 
            * envelope;
            
        const directionOffset = this.directionNoise.octaveNoise(noiseInput + 100, 3, 0.5) 
            * this.directionAmplitude 
            * this.amplitude 
            * envelope;

        return {
            position: positionOffset,
            direction: directionOffset
        };
    }

    /**
     * Reset animation to start
     */
    public reset(currentTime: number): void {
        this.startTime = currentTime;
    }

    /**
     * Set loop duration
     */
    public setDuration(duration: number): void {
        this.duration = duration;
    }
}

export default NoiseGenerator;

