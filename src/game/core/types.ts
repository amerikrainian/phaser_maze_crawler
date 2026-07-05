/** Integer grid coordinate. */
export interface Cell {
    x: number;
    y: number;
}

/** Floating-point world coordinate. */
export interface Vec2 {
    x: number;
    y: number;
}

/** Axis-aligned rectangle of grid cells. */
export interface CellRect {
    x: number;
    y: number;
    width: number;
    height: number;
}

export enum ChestContent {
    Empty = 'Empty',
    Explosive = 'Explosive',
    Apple = 'Apple',
    Teleport = 'Teleport',
    Curse = 'Curse',
    Math = 'Math',
    MaxHealthUpgrade = 'MaxHealthUpgrade',
}

export const CARDINAL_DIRECTIONS: readonly Cell[] = [
    { x: 0, y: -1 },
    { x: 0, y: 1 },
    { x: -1, y: 0 },
    { x: 1, y: 0 },
];

export function cellEquals(a: Cell, b: Cell): boolean {
    return a.x === b.x && a.y === b.y;
}

export function distance(a: Vec2, b: Vec2): number {
    return Math.hypot(a.x - b.x, a.y - b.y);
}
