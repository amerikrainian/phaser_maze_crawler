import { describe, expect, it } from 'vitest';
import { rollChestContent } from '../src/game/core/loot';
import { createSeededRng } from '../src/game/core/rng';
import { ChestContent } from '../src/game/core/types';
import { fakeRng } from './helpers';

describe('rollChestContent', () => {
    it.each([
        [0.0, ChestContent.Explosive],
        [0.25, ChestContent.Explosive],
        [0.26, ChestContent.Apple],
        [0.48, ChestContent.Apple],
        [0.49, ChestContent.Teleport],
        [0.66, ChestContent.Teleport],
        [0.67, ChestContent.Curse],
        [0.83, ChestContent.Curse],
        [0.84, ChestContent.Math],
        [0.91, ChestContent.Math],
        [0.92, ChestContent.MaxHealthUpgrade],
        [0.97, ChestContent.MaxHealthUpgrade],
        [0.98, ChestContent.Empty],
        [0.999, ChestContent.Empty],
    ])('maps roll %f to %s', (roll, expected) => {
        expect(rollChestContent(fakeRng([roll]))).toBe(expected);
    });

    it('only produces known contents over many rolls', () => {
        const rng = createSeededRng(5);
        const valid = new Set(Object.values(ChestContent));
        for (let i = 0; i < 500; i++) {
            expect(valid.has(rollChestContent(rng))).toBe(true);
        }
    });
});
