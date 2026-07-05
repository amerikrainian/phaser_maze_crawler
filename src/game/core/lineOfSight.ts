import { FloorGrid } from './grid';
import { Cell } from './types';

/**
 * Bresenham walk between two cells; sight is blocked by any solid cell after
 * the starting one.
 */
export function hasLineOfSight(grid: FloorGrid, start: Cell, end: Cell): boolean {
    let x = start.x;
    let y = start.y;
    const dx = Math.abs(end.x - start.x);
    const dy = Math.abs(end.y - start.y);
    const stepX = start.x < end.x ? 1 : -1;
    const stepY = start.y < end.y ? 1 : -1;
    let error = dx - dy;

    for (;;) {
        if (!(x === start.x && y === start.y) && !grid.isFloor(x, y)) {
            return false;
        }

        if (x === end.x && y === end.y) {
            return true;
        }

        const doubledError = error * 2;
        if (doubledError > -dy) {
            error -= dy;
            x += stepX;
        }
        if (doubledError < dx) {
            error += dx;
            y += stepY;
        }
    }
}
