import * as Phaser from 'phaser';
import {
    SPIKE_DAMAGE,
    SPIKE_DAMAGE_INTERVAL,
    SPIKE_INTERACT_DISTANCE,
    TILE_SIZE,
} from '../constants';
import { tileCenter } from '../core/grid';
import { getSpikeCount } from '../core/difficulty';
import { shuffle } from '../core/rng';
import { Cell, cellEquals, distance } from '../core/types';
import { HazardFrame, TextureKeys } from '../textures';
import { MazeContext } from './context';
import { addWorldImage } from './sprites';

interface Spike {
    cell: Cell;
    sprite: Phaser.GameObjects.Image;
}

const SPIKE_DEPTH = 4;

export class SpikeSystem {
    private readonly spikes: Spike[] = [];
    private damageTimer = 0;

    constructor(private readonly ctx: MazeContext) {}

    spawnAll(): void {
        const candidates = this.ctx.getOpenRoomCells(TILE_SIZE * 4);
        shuffle(candidates, this.ctx.rng);
        const count = Math.min(getSpikeCount(this.ctx.rooms.length, this.ctx.level), candidates.length);

        for (let i = 0; i < count; i++) {
            const cell = candidates[i];
            if (this.ctx.isOccupied(cell)) {
                continue;
            }

            const sprite = addWorldImage(
                this.ctx.gameScene,
                TextureKeys.Hazards,
                HazardFrame.Spikes,
                tileCenter(cell, TILE_SIZE),
                TILE_SIZE * 0.92,
                SPIKE_DEPTH,
            );
            this.spikes.push({ cell, sprite });
        }
    }

    /** Ticks periodic damage while the player stands (not jumping) on a spike. */
    update(delta: number): void {
        if (this.ctx.isPlayerJumping() || !this.spikeUnderPlayer()) {
            this.damageTimer = 0;
            return;
        }

        this.damageTimer -= delta;
        if (this.damageTimer <= 0) {
            this.ctx.hurtPlayer(SPIKE_DAMAGE, true, 'Spikes');
            this.damageTimer = SPIKE_DAMAGE_INTERVAL;
        }
    }

    /** Nearest spike in interact range, or null. */
    findNearestInteractable(): Spike | null {
        let nearest: Spike | null = null;
        let nearestDistance = SPIKE_INTERACT_DISTANCE;

        for (const spike of this.spikes) {
            const dist = distance(spike.sprite, this.ctx.playerPosition());
            if (dist <= nearestDistance) {
                nearest = spike;
                nearestDistance = dist;
            }
        }

        return nearest;
    }

    smash(spike: Spike): void {
        spike.sprite.destroy();
        this.spikes.splice(this.spikes.indexOf(spike), 1);
        this.ctx.setStatus('Spike smashed');
    }

    occupies(cell: Cell): boolean {
        return this.spikes.some((spike) => cellEquals(spike.cell, cell));
    }

    private spikeUnderPlayer(): Spike | null {
        const playerCell = this.ctx.playerCell();
        return this.spikes.find((spike) => cellEquals(spike.cell, playerCell)) ?? null;
    }
}
