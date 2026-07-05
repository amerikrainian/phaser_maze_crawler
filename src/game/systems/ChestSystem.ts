import * as Phaser from 'phaser';
import { CHEST_OPEN_DISTANCE, TILE_SIZE } from '../constants';
import { tileCenter } from '../core/grid';
import { getChestCount } from '../core/difficulty';
import { rollChestContent } from '../core/loot';
import { shuffle } from '../core/rng';
import { Cell, cellEquals, ChestContent, distance, Vec2 } from '../core/types';
import { MazeFrame, TextureKeys } from '../textures';
import { MazeContext } from './context';
import { addWorldImage } from './sprites';

interface Chest {
    cell: Cell;
    content: ChestContent;
    sprite: Phaser.GameObjects.Image;
}

export interface OpenedChest {
    content: ChestContent;
    position: Vec2;
}

const CHEST_DEPTH = 6;

export class ChestSystem {
    private readonly chests: Chest[] = [];

    constructor(private readonly ctx: MazeContext) {}

    spawnAll(): void {
        const candidates = this.ctx.getOpenRoomCells(TILE_SIZE * 5);
        shuffle(candidates, this.ctx.rng);
        const count = Math.min(getChestCount(this.ctx.rooms.length), candidates.length);

        for (let i = 0; i < count; i++) {
            this.trySpawnAt(candidates[i]);
        }
    }

    /** Keeps chest supply up after one is consumed. */
    spawnReplacement(): void {
        const candidates = this.ctx.getOpenRoomCells(TILE_SIZE * 3);
        shuffle(candidates, this.ctx.rng);
        for (const cell of candidates) {
            if (this.trySpawnAt(cell)) {
                return;
            }
        }
    }

    findNearestOpenable(): Chest | null {
        let nearest: Chest | null = null;
        let nearestDistance = CHEST_OPEN_DISTANCE;

        for (const chest of this.chests) {
            const dist = distance(chest.sprite, this.ctx.playerPosition());
            if (dist <= nearestDistance) {
                nearest = chest;
                nearestDistance = dist;
            }
        }

        return nearest;
    }

    /** Removes the chest and reports what was inside; the scene applies the outcome. */
    open(chest: Chest): OpenedChest {
        const position = { x: chest.sprite.x, y: chest.sprite.y };
        this.chests.splice(this.chests.indexOf(chest), 1);
        chest.sprite.destroy();
        return { content: chest.content, position };
    }

    occupies(cell: Cell): boolean {
        return this.chests.some((chest) => cellEquals(chest.cell, cell));
    }

    private trySpawnAt(cell: Cell): boolean {
        if (!this.ctx.grid.isFloor(cell.x, cell.y) || this.ctx.isOccupied(cell)) {
            return false;
        }

        const sprite = addWorldImage(
            this.ctx.gameScene,
            TextureKeys.Maze,
            MazeFrame.ChestClosed,
            tileCenter(cell, TILE_SIZE),
            TILE_SIZE * 0.86,
            CHEST_DEPTH,
        );
        this.chests.push({ cell, content: rollChestContent(this.ctx.rng), sprite });
        return true;
    }
}
