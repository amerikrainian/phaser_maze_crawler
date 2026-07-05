import { Cell, Vec2 } from './types';

/** Boolean floor map: true cells are walkable, everything else is solid. */
export class FloorGrid {
    private readonly floor: boolean[];

    constructor(
        readonly width: number,
        readonly height: number,
    ) {
        this.floor = new Array<boolean>(width * height).fill(false);
    }

    isInside(x: number, y: number): boolean {
        return x >= 0 && y >= 0 && x < this.width && y < this.height;
    }

    isFloor(x: number, y: number): boolean {
        return this.isInside(x, y) && this.floor[y * this.width + x];
    }

    /** Carves a floor cell, keeping a solid one-cell border around the map. */
    carve(x: number, y: number): void {
        if (x >= 1 && y >= 1 && x < this.width - 1 && y < this.height - 1) {
            this.floor[y * this.width + x] = true;
        }
    }

    /** True if any of the eight neighbours is a floor cell. */
    touchesFloor(x: number, y: number): boolean {
        for (let dx = -1; dx <= 1; dx++) {
            for (let dy = -1; dy <= 1; dy++) {
                if ((dx !== 0 || dy !== 0) && this.isFloor(x + dx, y + dy)) {
                    return true;
                }
            }
        }

        return false;
    }

    /** A wall that can be smashed: solid, not on the border, adjacent to floor. */
    isBreakableWall(cell: Cell): boolean {
        return (
            cell.x > 0 &&
            cell.y > 0 &&
            cell.x < this.width - 1 &&
            cell.y < this.height - 1 &&
            !this.isFloor(cell.x, cell.y) &&
            this.touchesFloor(cell.x, cell.y)
        );
    }

    /** Cells reachable from start via cardinal floor moves. */
    floodFill(start: Cell): boolean[] {
        const visited = new Array<boolean>(this.width * this.height).fill(false);
        if (!this.isFloor(start.x, start.y)) {
            return visited;
        }

        const queue: Cell[] = [start];
        visited[start.y * this.width + start.x] = true;

        while (queue.length > 0) {
            const cell = queue.shift()!;
            for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0]] as const) {
                const nx = cell.x + dx;
                const ny = cell.y + dy;
                if (this.isFloor(nx, ny) && !visited[ny * this.width + nx]) {
                    visited[ny * this.width + nx] = true;
                    queue.push({ x: nx, y: ny });
                }
            }
        }

        return visited;
    }

    isVisited(visited: boolean[], x: number, y: number): boolean {
        return visited[y * this.width + x];
    }
}

export function tileCenter(cell: Cell, tileSize: number): Vec2 {
    return { x: (cell.x + 0.5) * tileSize, y: (cell.y + 0.5) * tileSize };
}

export function worldToCell(position: Vec2, tileSize: number): Cell {
    return { x: Math.floor(position.x / tileSize), y: Math.floor(position.y / tileSize) };
}
