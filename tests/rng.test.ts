import { describe, expect, it } from 'vitest';
import { createSeededRng, shuffle } from '../src/game/core/rng';

describe('createSeededRng', () => {
    it('is deterministic for the same seed', () => {
        const a = createSeededRng(42);
        const b = createSeededRng(42);
        for (let i = 0; i < 100; i++) {
            expect(a.next()).toBe(b.next());
        }
    });

    it('produces different sequences for different seeds', () => {
        const a = createSeededRng(1);
        const b = createSeededRng(2);
        const values = Array.from({ length: 10 }, () => a.next() === b.next());
        expect(values.every(Boolean)).toBe(false);
    });

    it('keeps next() in [0, 1)', () => {
        const rng = createSeededRng(7);
        for (let i = 0; i < 1000; i++) {
            const value = rng.next();
            expect(value).toBeGreaterThanOrEqual(0);
            expect(value).toBeLessThan(1);
        }
    });

    it('keeps intBetween within inclusive bounds and hits both ends', () => {
        const rng = createSeededRng(3);
        const seen = new Set<number>();
        for (let i = 0; i < 1000; i++) {
            const value = rng.intBetween(2, 5);
            expect(value).toBeGreaterThanOrEqual(2);
            expect(value).toBeLessThanOrEqual(5);
            seen.add(value);
        }
        expect(seen).toEqual(new Set([2, 3, 4, 5]));
    });
});

describe('shuffle', () => {
    it('keeps the same elements', () => {
        const rng = createSeededRng(11);
        const items = [1, 2, 3, 4, 5, 6, 7];
        const copy = [...items];
        shuffle(copy, rng);
        expect([...copy].sort()).toEqual([...items].sort());
    });
});
