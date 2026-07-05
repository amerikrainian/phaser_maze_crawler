import * as Phaser from 'phaser';
import { DeathCause, SoundKey } from '../audio';
import { FloorGrid } from '../core/grid';
import { Rng } from '../core/rng';
import { Cell, CellRect, Vec2 } from '../core/types';

/** Everything the entity systems need from the maze scene. */
export interface MazeContext {
    readonly gameScene: Phaser.Scene;
    readonly grid: FloorGrid;
    readonly rooms: CellRect[];
    readonly rng: Rng;
    readonly level: number;

    playerPosition(): Vec2;
    playerCell(): Cell;
    isPlayerJumping(): boolean;
    /**
     * Damage the player; statusText is shown in the HUD if damage connects.
     * cause picks the death sound if this kills (defaults to 'generic').
     */
    hurtPlayer(amount: number, outsideSource: boolean, statusText: string, cause?: DeathCause): void;
    setStatus(text: string): void;
    playSound(key: SoundKey): void;
    /** True if the cell holds a chest, spike, rock, zombie, the portal, or (optionally) is near the player. */
    isOccupied(cell: Cell, keepClearOfPlayer?: boolean): boolean;
    /** Interior room cells that are floor and at least the given distance from the player. */
    getOpenRoomCells(minimumPlayerDistance: number): Cell[];
}
