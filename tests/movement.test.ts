import { describe, expect, it } from 'vitest';
import { FloorGrid, tileCenter } from '../src/game/core/grid';
import { canEntityStandAt, moveWithCollision } from '../src/game/core/movement';

const TILE = 48;
const RADIUS = 14;

/** 3x3 open room at cells (1..3, 1..3). */
function room(): FloorGrid {
    const grid = new FloorGrid(5, 5);
    for (let x = 1; x <= 3; x++) {
        for (let y = 1; y <= 3; y++) {
            grid.carve(x, y);
        }
    }
    return grid;
}

describe('canEntityStandAt', () => {
    it('allows standing in the middle of open floor', () => {
        expect(canEntityStandAt(room(), tileCenter({ x: 2, y: 2 }, TILE), RADIUS, TILE)).toBe(true);
    });

    it('rejects positions whose corners overlap walls', () => {
        // One radius away from the room edge, corners poke into the wall.
        const nearWall = { x: 1 * TILE + 5, y: 2.5 * TILE };
        expect(canEntityStandAt(room(), nearWall, RADIUS, TILE)).toBe(false);
    });
});

describe('moveWithCollision', () => {
    it('moves freely across open floor', () => {
        const from = tileCenter({ x: 2, y: 2 }, TILE);
        const resolved = moveWithCollision(room(), from, { x: 10, y: -8 }, RADIUS, TILE);
        expect(resolved).toEqual({ x: from.x + 10, y: from.y - 8 });
    });

    it('slides along a wall instead of stopping dead', () => {
        const from = tileCenter({ x: 2, y: 2 }, TILE);
        // Push hard into the right wall while also moving down.
        const resolved = moveWithCollision(room(), from, { x: 500, y: 10 }, RADIUS, TILE);
        expect(resolved.x).toBe(from.x); // blocked horizontally
        expect(resolved.y).toBe(from.y + 10); // still moved vertically
    });
});
