import { describe, expect, it } from 'vitest';
import {
    getChestCount,
    getRockClusterMax,
    getRockClusterMin,
    getRockFallInterval,
    getSpikeCount,
    getZombieCount,
} from '../src/game/core/difficulty';

describe('difficulty scaling', () => {
    it('clamps spike count between 8 and 28', () => {
        expect(getSpikeCount(2, 1)).toBe(8);
        expect(getSpikeCount(10, 1)).toBe(10);
        expect(getSpikeCount(10, 50)).toBe(28);
    });

    it('clamps chest count between 8 and 16', () => {
        expect(getChestCount(1)).toBe(8);
        expect(getChestCount(6)).toBe(12);
        expect(getChestCount(50)).toBe(16);
    });

    it('clamps zombie count between 4 and 14', () => {
        expect(getZombieCount(1)).toBe(4);
        expect(getZombieCount(5)).toBe(8);
        expect(getZombieCount(100)).toBe(14);
    });

    it('speeds up rock falls with level but never below 1.15s', () => {
        expect(getRockFallInterval(1)).toBeCloseTo(3.4);
        expect(getRockFallInterval(2)).toBeCloseTo(3.18);
        expect(getRockFallInterval(100)).toBeCloseTo(1.15);
    });

    it('grows rock clusters with level up to a cap', () => {
        expect(getRockClusterMin(1)).toBe(3);
        expect(getRockClusterMax(1)).toBe(5);
        expect(getRockClusterMin(100)).toBe(6);
        expect(getRockClusterMax(100)).toBe(10);
    });
});
