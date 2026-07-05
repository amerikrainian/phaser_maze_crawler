import { describe, expect, it } from 'vitest';
import { FloorGrid } from '../src/game/core/grid';
import { hasLineOfSight } from '../src/game/core/lineOfSight';

function openGrid(width: number, height: number): FloorGrid {
    const grid = new FloorGrid(width, height);
    for (let x = 1; x < width - 1; x++) {
        for (let y = 1; y < height - 1; y++) {
            grid.carve(x, y);
        }
    }
    return grid;
}

describe('hasLineOfSight', () => {
    it('sees along an open straight line', () => {
        const grid = openGrid(20, 20);
        expect(hasLineOfSight(grid, { x: 2, y: 5 }, { x: 15, y: 5 })).toBe(true);
    });

    it('sees along an open diagonal', () => {
        const grid = openGrid(20, 20);
        expect(hasLineOfSight(grid, { x: 2, y: 2 }, { x: 12, y: 12 })).toBe(true);
    });

    it('is blocked by a wall between the points', () => {
        const grid = openGrid(20, 20);
        // Rebuild a vertical wall at x=8 by leaving it uncarved.
        const walled = new FloorGrid(20, 20);
        for (let x = 1; x < 19; x++) {
            for (let y = 1; y < 19; y++) {
                if (x !== 8) {
                    walled.carve(x, y);
                }
            }
        }
        expect(hasLineOfSight(grid, { x: 2, y: 5 }, { x: 15, y: 5 })).toBe(true);
        expect(hasLineOfSight(walled, { x: 2, y: 5 }, { x: 15, y: 5 })).toBe(false);
    });

    it('sees itself even from a solid cell', () => {
        const grid = new FloorGrid(10, 10);
        expect(hasLineOfSight(grid, { x: 3, y: 3 }, { x: 3, y: 3 })).toBe(true);
    });
});
