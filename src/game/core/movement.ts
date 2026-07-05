import { FloorGrid, worldToCell } from './grid';
import { Vec2 } from './types';

/**
 * An entity occupies a square of the given radius; it can stand somewhere only
 * if all four corners are over floor.
 */
export function canEntityStandAt(grid: FloorGrid, position: Vec2, radius: number, tileSize: number): boolean {
    const corners: Vec2[] = [
        { x: position.x - radius, y: position.y - radius },
        { x: position.x + radius, y: position.y - radius },
        { x: position.x - radius, y: position.y + radius },
        { x: position.x + radius, y: position.y + radius },
    ];

    return corners.every((corner) => {
        const cell = worldToCell(corner, tileSize);
        return grid.isFloor(cell.x, cell.y);
    });
}

/**
 * Moves an entity axis-by-axis so it can slide along walls, matching the
 * original game's collision behaviour. Returns the resolved position.
 */
export function moveWithCollision(
    grid: FloorGrid,
    position: Vec2,
    movement: Vec2,
    radius: number,
    tileSize: number,
): Vec2 {
    const resolved = { ...position };

    const nextX = { x: resolved.x + movement.x, y: resolved.y };
    if (canEntityStandAt(grid, nextX, radius, tileSize)) {
        resolved.x = nextX.x;
    }

    const nextY = { x: resolved.x, y: resolved.y + movement.y };
    if (canEntityStandAt(grid, nextY, radius, tileSize)) {
        resolved.y = nextY.y;
    }

    return resolved;
}
