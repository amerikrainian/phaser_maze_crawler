import { describe, expect, it } from 'vitest';
import { FloorGrid, tileCenter, worldToCell } from '../src/game/core/grid';

describe('FloorGrid', () => {
    it('never carves the outer border', () => {
        const grid = new FloorGrid(10, 10);
        grid.carve(0, 0);
        grid.carve(9, 5);
        grid.carve(5, 9);
        expect(grid.isFloor(0, 0)).toBe(false);
        expect(grid.isFloor(9, 5)).toBe(false);
        expect(grid.isFloor(5, 9)).toBe(false);
    });

    it('reports floor only inside bounds', () => {
        const grid = new FloorGrid(10, 10);
        grid.carve(3, 3);
        expect(grid.isFloor(3, 3)).toBe(true);
        expect(grid.isFloor(-1, 3)).toBe(false);
        expect(grid.isFloor(3, 100)).toBe(false);
    });

    it('touchesFloor detects diagonal neighbours', () => {
        const grid = new FloorGrid(10, 10);
        grid.carve(4, 4);
        expect(grid.touchesFloor(5, 5)).toBe(true);
        expect(grid.touchesFloor(6, 6)).toBe(false);
        expect(grid.touchesFloor(4, 4)).toBe(false);
    });

    it('isBreakableWall requires a solid non-border cell next to floor', () => {
        const grid = new FloorGrid(10, 10);
        grid.carve(4, 4);
        expect(grid.isBreakableWall({ x: 4, y: 5 })).toBe(true);
        expect(grid.isBreakableWall({ x: 4, y: 4 })).toBe(false); // already floor
        expect(grid.isBreakableWall({ x: 8, y: 8 })).toBe(false); // no adjacent floor
        expect(grid.isBreakableWall({ x: 0, y: 4 })).toBe(false); // border
    });

    it('floodFill visits exactly the connected floor cells', () => {
        const grid = new FloorGrid(10, 10);
        grid.carve(2, 2);
        grid.carve(3, 2);
        grid.carve(6, 6); // disconnected pocket
        const visited = grid.floodFill({ x: 2, y: 2 });
        expect(grid.isVisited(visited, 2, 2)).toBe(true);
        expect(grid.isVisited(visited, 3, 2)).toBe(true);
        expect(grid.isVisited(visited, 6, 6)).toBe(false);
    });
});

describe('coordinate conversion', () => {
    it('round-trips tileCenter through worldToCell', () => {
        for (const cell of [{ x: 0, y: 0 }, { x: 5, y: 3 }, { x: 54, y: 36 }]) {
            expect(worldToCell(tileCenter(cell, 48), 48)).toEqual(cell);
        }
    });

    it('floors world positions into cells', () => {
        expect(worldToCell({ x: 47.9, y: 0 }, 48)).toEqual({ x: 0, y: 0 });
        expect(worldToCell({ x: 48, y: 0 }, 48)).toEqual({ x: 1, y: 0 });
    });
});
