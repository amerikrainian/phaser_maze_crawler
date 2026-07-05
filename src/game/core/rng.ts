/** Random number source; injectable so game logic stays deterministic in tests. */
export interface Rng {
    /** Uniform float in [0, 1). */
    next(): number;
    /** Uniform integer in [min, max] inclusive. */
    intBetween(min: number, max: number): number;
    /** Uniform float in [min, max). */
    floatBetween(min: number, max: number): number;
}

class BaseRng implements Rng {
    constructor(private readonly source: () => number) {}

    next(): number {
        return this.source();
    }

    intBetween(min: number, max: number): number {
        return min + Math.floor(this.next() * (max - min + 1));
    }

    floatBetween(min: number, max: number): number {
        return min + this.next() * (max - min);
    }
}

/** Deterministic RNG (mulberry32) for tests and seeded runs. */
export function createSeededRng(seed: number): Rng {
    let state = seed >>> 0;
    return new BaseRng(() => {
        state = (state + 0x6d2b79f5) | 0;
        let t = Math.imul(state ^ (state >>> 15), 1 | state);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    });
}

export function createRandomRng(): Rng {
    return new BaseRng(Math.random);
}

/** In-place Fisher-Yates shuffle. */
export function shuffle<T>(items: T[], rng: Rng): void {
    for (let i = items.length - 1; i > 0; i--) {
        const j = rng.intBetween(0, i);
        [items[i], items[j]] = [items[j], items[i]];
    }
}
