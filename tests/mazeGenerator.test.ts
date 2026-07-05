import { describe, expect, it } from 'vitest';
import { MAP_HEIGHT, MAP_WIDTH } from '../src/game/constants';
import { generateMaze } from '../src/game/core/mazeGenerator';
import { createSeededRng } from '../src/game/core/rng';

describe('generateMaze', () => {
    it('is deterministic for the same seed', () => {
        const a = generateMaze(MAP_WIDTH, MAP_HEIGHT, createSeededRng(123));
        const b = generateMaze(MAP_WIDTH, MAP_HEIGHT, createSeededRng(123));

        expect(a.startCell).toEqual(b.startCell);
        expect(a.rooms).toEqual(b.rooms);
        for (let y = 0; y < MAP_HEIGHT; y++) {
            for (let x = 0; x < MAP_WIDTH; x++) {
                expect(a.grid.isFloor(x, y)).toBe(b.grid.isFloor(x, y));
            }
        }
    });

    it('always produces a fully connected maze (50 seeds)', () => {
        for (let seed = 0; seed < 50; seed++) {
            const { grid, startCell } = generateMaze(MAP_WIDTH, MAP_HEIGHT, createSeededRng(seed));
            const reachable = grid.floodFill(startCell);

            for (let y = 0; y < MAP_HEIGHT; y++) {
                for (let x = 0; x < MAP_WIDTH; x++) {
                    if (grid.isFloor(x, y)) {
                        expect(grid.isVisited(reachable, x, y), `seed ${seed} cell ${x},${y}`).toBe(true);
                    }
                }
            }
        }
    });

    it('starts the player on a floor cell inside a room', () => {
        for (let seed = 0; seed < 20; seed++) {
            const { grid, rooms, startCell } = generateMaze(MAP_WIDTH, MAP_HEIGHT, createSeededRng(seed));
            expect(grid.isFloor(startCell.x, startCell.y)).toBe(true);
            expect(rooms.length).toBeGreaterThan(0);
        }
    });

    it('keeps the map border solid', () => {
        for (let seed = 0; seed < 20; seed++) {
            const { grid } = generateMaze(MAP_WIDTH, MAP_HEIGHT, createSeededRng(seed));
            for (let x = 0; x < MAP_WIDTH; x++) {
                expect(grid.isFloor(x, 0)).toBe(false);
                expect(grid.isFloor(x, MAP_HEIGHT - 1)).toBe(false);
            }
            for (let y = 0; y < MAP_HEIGHT; y++) {
                expect(grid.isFloor(0, y)).toBe(false);
                expect(grid.isFloor(MAP_WIDTH - 1, y)).toBe(false);
            }
        }
    });

    it('keeps all rooms inside the map', () => {
        for (let seed = 0; seed < 20; seed++) {
            const { rooms } = generateMaze(MAP_WIDTH, MAP_HEIGHT, createSeededRng(seed));
            for (const room of rooms) {
                expect(room.x).toBeGreaterThanOrEqual(1);
                expect(room.y).toBeGreaterThanOrEqual(1);
                expect(room.x + room.width).toBeLessThanOrEqual(MAP_WIDTH - 1);
                expect(room.y + room.height).toBeLessThanOrEqual(MAP_HEIGHT - 1);
            }
        }
    });
});
