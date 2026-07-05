import * as Phaser from 'phaser';
import { TILE_SIZE } from '../constants';
import { FloorGrid, tileCenter } from '../core/grid';
import { Cell } from '../core/types';
import { MazeFrame, TextureKeys } from '../textures';
import { addWorldImage } from './sprites';

const FLOOR_DEPTH = 0;
const WALL_DEPTH = 1;

/** Renders the floor/wall tiles and keeps them in sync when walls are smashed. */
export class TileRenderer {
    private readonly floorTiles = new Map<string, Phaser.GameObjects.Image>();
    private readonly wallTiles = new Map<string, Phaser.GameObjects.Image>();

    constructor(
        private readonly scene: Phaser.Scene,
        private readonly grid: FloorGrid,
    ) {}

    buildAll(): void {
        for (let y = 0; y < this.grid.height; y++) {
            for (let x = 0; x < this.grid.width; x++) {
                if (this.grid.isFloor(x, y)) {
                    this.addFloorTile({ x, y });
                } else if (this.grid.touchesFloor(x, y)) {
                    this.addWallTile({ x, y });
                }
            }
        }
    }

    /** Turns a wall cell into floor and adds wall tiles around newly exposed solids. */
    smashWall(cell: Cell): void {
        this.grid.carve(cell.x, cell.y);

        const wall = this.wallTiles.get(keyOf(cell));
        if (wall) {
            wall.destroy();
            this.wallTiles.delete(keyOf(cell));
        }

        this.addFloorTile(cell);

        for (let dx = -1; dx <= 1; dx++) {
            for (let dy = -1; dy <= 1; dy++) {
                if (dx === 0 && dy === 0) {
                    continue;
                }

                const neighbor = { x: cell.x + dx, y: cell.y + dy };
                if (
                    this.grid.isInside(neighbor.x, neighbor.y) &&
                    !this.grid.isFloor(neighbor.x, neighbor.y) &&
                    this.grid.touchesFloor(neighbor.x, neighbor.y)
                ) {
                    this.addWallTile(neighbor);
                }
            }
        }
    }

    private addFloorTile(cell: Cell): void {
        if (this.floorTiles.has(keyOf(cell))) {
            return;
        }

        const tile = addWorldImage(
            this.scene,
            TextureKeys.Maze,
            MazeFrame.Floor,
            tileCenter(cell, TILE_SIZE),
            TILE_SIZE,
            FLOOR_DEPTH,
        );
        this.floorTiles.set(keyOf(cell), tile);
    }

    private addWallTile(cell: Cell): void {
        if (this.wallTiles.has(keyOf(cell)) || this.grid.isFloor(cell.x, cell.y)) {
            return;
        }

        const tile = addWorldImage(
            this.scene,
            TextureKeys.Maze,
            MazeFrame.Wall,
            tileCenter(cell, TILE_SIZE),
            TILE_SIZE,
            WALL_DEPTH,
        );
        this.wallTiles.set(keyOf(cell), tile);
    }
}

function keyOf(cell: Cell): string {
    return `${cell.x},${cell.y}`;
}
