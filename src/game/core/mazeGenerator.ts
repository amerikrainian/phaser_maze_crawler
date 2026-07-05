import { FloorGrid } from './grid';
import { Rng } from './rng';
import { Cell, CellRect } from './types';

export interface MazeLayout {
    grid: FloorGrid;
    rooms: CellRect[];
    startCell: Cell;
}

/**
 * Generates a maze by recursively splitting the map (BSP), carving a room in
 * each leaf, connecting sibling regions with L-shaped corridors, and finally
 * repairing any disconnected pockets so every floor cell is reachable.
 */
export function generateMaze(width: number, height: number, rng: Rng): MazeLayout {
    const grid = new FloorGrid(width, height);
    const rooms: CellRect[] = [];

    carveBsp(grid, rooms, { x: 2, y: 2, width: width - 4, height: height - 4 }, 0, rng);

    const startCell = getStartCell(rooms, width, height);
    repairDisconnected(grid, startCell);

    return { grid, rooms, startCell };
}

export function getStartCell(rooms: CellRect[], width: number, height: number): Cell {
    return rooms.length > 0
        ? roomCenter(rooms[0])
        : { x: Math.floor(width / 2), y: Math.floor(height / 2) };
}

function roomCenter(room: CellRect): Cell {
    return {
        x: room.x + Math.floor(room.width / 2),
        y: room.y + Math.floor(room.height / 2),
    };
}

function carveBsp(grid: FloorGrid, rooms: CellRect[], area: CellRect, depth: number, rng: Rng): Cell {
    if (depth >= 5 || area.width < 13 || area.height < 13) {
        return carveRoom(grid, rooms, area, rng);
    }

    const splitVertical = area.width > area.height || (area.width === area.height && rng.next() < 0.5);

    if (splitVertical) {
        if (area.width < 16) {
            return carveRoom(grid, rooms, area, rng);
        }

        const split = rng.intBetween(7, area.width - 7);
        const left: CellRect = { x: area.x, y: area.y, width: split, height: area.height };
        const right: CellRect = { x: area.x + split, y: area.y, width: area.width - split, height: area.height };
        const leftCenter = carveBsp(grid, rooms, left, depth + 1, rng);
        const rightCenter = carveBsp(grid, rooms, right, depth + 1, rng);
        carveCorridor(grid, leftCenter, rightCenter, rng);
        return rng.next() < 0.5 ? leftCenter : rightCenter;
    }

    if (area.height < 16) {
        return carveRoom(grid, rooms, area, rng);
    }

    const split = rng.intBetween(7, area.height - 7);
    const top: CellRect = { x: area.x, y: area.y, width: area.width, height: split };
    const bottom: CellRect = { x: area.x, y: area.y + split, width: area.width, height: area.height - split };
    const topCenter = carveBsp(grid, rooms, top, depth + 1, rng);
    const bottomCenter = carveBsp(grid, rooms, bottom, depth + 1, rng);
    carveCorridor(grid, topCenter, bottomCenter, rng);
    return rng.next() < 0.5 ? topCenter : bottomCenter;
}

function carveRoom(grid: FloorGrid, rooms: CellRect[], area: CellRect, rng: Rng): Cell {
    const maxWidth = Math.max(5, area.width - 2);
    const maxHeight = Math.max(5, area.height - 2);
    const width = rng.intBetween(5, maxWidth);
    const height = rng.intBetween(5, maxHeight);
    const offsetX = rng.intBetween(1, Math.max(1, area.width - width - 1));
    const offsetY = rng.intBetween(1, Math.max(1, area.height - height - 1));
    const room: CellRect = { x: area.x + offsetX, y: area.y + offsetY, width, height };

    for (let x = room.x; x < room.x + room.width; x++) {
        for (let y = room.y; y < room.y + room.height; y++) {
            grid.carve(x, y);
        }
    }

    rooms.push(room);
    return roomCenter(room);
}

export function carveCorridor(grid: FloorGrid, a: Cell, b: Cell, rng: Rng): void {
    if (rng.next() < 0.5) {
        carveHorizontal(grid, a.x, b.x, a.y);
        carveVertical(grid, a.y, b.y, b.x);
    } else {
        carveVertical(grid, a.y, b.y, a.x);
        carveHorizontal(grid, a.x, b.x, b.y);
    }
}

function carveHorizontal(grid: FloorGrid, fromX: number, toX: number, y: number): void {
    const start = Math.min(fromX, toX);
    const end = Math.max(fromX, toX);
    for (let x = start; x <= end; x++) {
        grid.carve(x, y);
        grid.carve(x, y + 1);
    }
}

function carveVertical(grid: FloorGrid, fromY: number, toY: number, x: number): void {
    const start = Math.min(fromY, toY);
    const end = Math.max(fromY, toY);
    for (let y = start; y <= end; y++) {
        grid.carve(x, y);
        grid.carve(x + 1, y);
    }
}

function repairDisconnected(grid: FloorGrid, startCell: Cell): void {
    if (!grid.isFloor(startCell.x, startCell.y)) {
        grid.carve(startCell.x, startCell.y);
    }

    // Corridors always connect at least one new cell, so this terminates well
    // before the pass limit; the limit only guards against a logic regression.
    const maxPasses = grid.width * grid.height;
    // Corridor carving is random in the original, but the repair path only
    // needs any L-connection; a fixed elbow keeps repair deterministic.
    const elbowRng = { next: () => 0, intBetween: () => 0, floatBetween: () => 0 };

    for (let pass = 0; pass < maxPasses; pass++) {
        const reachable = grid.floodFill(startCell);
        const disconnected = findDisconnectedFloor(grid, reachable);
        if (disconnected === null) {
            return;
        }

        const anchor = findNearestReachableFloor(grid, disconnected, reachable, startCell);
        carveCorridor(grid, anchor, disconnected, elbowRng);
    }
}

function findDisconnectedFloor(grid: FloorGrid, reachable: boolean[]): Cell | null {
    for (let y = 1; y < grid.height - 1; y++) {
        for (let x = 1; x < grid.width - 1; x++) {
            if (grid.isFloor(x, y) && !grid.isVisited(reachable, x, y)) {
                return { x, y };
            }
        }
    }

    return null;
}

function findNearestReachableFloor(grid: FloorGrid, target: Cell, reachable: boolean[], fallback: Cell): Cell {
    let nearest = fallback;
    let nearestDistance = Number.MAX_SAFE_INTEGER;

    for (let y = 1; y < grid.height - 1; y++) {
        for (let x = 1; x < grid.width - 1; x++) {
            if (!grid.isVisited(reachable, x, y)) {
                continue;
            }

            const dist = Math.abs(target.x - x) + Math.abs(target.y - y);
            if (dist < nearestDistance) {
                nearest = { x, y };
                nearestDistance = dist;
            }
        }
    }

    return nearest;
}
