import * as Phaser from 'phaser';
import {
    LAUNCHED_ROCK_RANGE,
    LAUNCHED_ROCK_SPEED,
    ROCK_CLUSTER_RADIUS,
    ROCK_FALL_DURATION,
    ROCK_LAND_DAMAGE,
    ROCK_PICKUP_DISTANCE,
    TILE_SIZE,
} from '../constants';
import { SoundKeys } from '../audio';
import { tileCenter, worldToCell } from '../core/grid';
import { getRockClusterMax, getRockClusterMin, getRockFallInterval } from '../core/difficulty';
import { shuffle } from '../core/rng';
import { Cell, cellEquals, distance } from '../core/types';
import { HazardFrame, TextureKeys } from '../textures';
import { MazeContext } from './context';
import { addWorldImage } from './sprites';
import { TileRenderer } from './TileRenderer';
import { ZombieSystem } from './ZombieSystem';

interface FallingRock {
    cell: Cell;
    sprite: Phaser.GameObjects.Image;
    fallTimer: number;
    landed: boolean;
}

interface LaunchedRock {
    sprite: Phaser.GameObjects.Image;
    direction: Cell;
    distanceTraveled: number;
}

const FALLING_DEPTH = 14;
const LANDED_DEPTH = 5;
const LAUNCHED_DEPTH = 13;
const FALL_START_HEIGHT = 180;

/**
 * Falling rock clusters that rain near the player (pick them up once landed)
 * and thrown rocks that damage zombies or smash walls.
 */
export class RockSystem {
    private readonly fallingRocks: FallingRock[] = [];
    private readonly launchedRocks: LaunchedRock[] = [];
    private spawnTimer = 1.4;

    constructor(
        private readonly ctx: MazeContext,
        private readonly tiles: TileRenderer,
        private readonly zombies: ZombieSystem,
        private readonly onPickup: () => void,
    ) {}

    update(delta: number): void {
        this.updateFalling(delta);
        this.updateLaunched(delta);
    }

    launch(facing: Cell): void {
        const playerPosition = this.ctx.playerPosition();
        const sprite = addWorldImage(
            this.ctx.gameScene,
            TextureKeys.Hazards,
            HazardFrame.Rock,
            {
                x: playerPosition.x + facing.x * TILE_SIZE * 0.55,
                y: playerPosition.y + facing.y * TILE_SIZE * 0.55,
            },
            TILE_SIZE * 0.52,
            LAUNCHED_DEPTH,
        );
        this.launchedRocks.push({ sprite, direction: facing, distanceTraveled: 0 });
        this.ctx.setStatus('Rock thrown');
    }

    occupies(cell: Cell): boolean {
        return this.fallingRocks.some((rock) => cellEquals(rock.cell, cell));
    }

    private updateFalling(delta: number): void {
        this.spawnTimer -= delta;
        if (this.spawnTimer <= 0) {
            this.spawnCluster();
            this.spawnTimer =
                getRockFallInterval(this.ctx.level) + this.ctx.rng.floatBetween(-0.35, 0.55);
        }

        for (let i = this.fallingRocks.length - 1; i >= 0; i--) {
            const rock = this.fallingRocks[i];
            if (!rock.landed) {
                this.updateFallAnimation(rock, delta, i);
                continue;
            }

            if (distance(rock.sprite, this.ctx.playerPosition()) <= ROCK_PICKUP_DISTANCE) {
                this.onPickup();
                this.ctx.playSound(SoundKeys.RockPickedUp);
                this.ctx.setStatus('Rock picked up');
                this.removeFallingRock(i);
            }
        }
    }

    private updateFallAnimation(rock: FallingRock, delta: number, index: number): void {
        rock.fallTimer += delta;
        const progress = Math.min(1, rock.fallTimer / ROCK_FALL_DURATION);
        const target = tileCenter(rock.cell, TILE_SIZE);
        rock.sprite.setPosition(target.x, target.y - FALL_START_HEIGHT * (1 - progress));
        rock.sprite.setAlpha(0.45 + progress * 0.55);

        if (progress >= 1) {
            rock.landed = true;
            rock.sprite.setPosition(target.x, target.y);
            rock.sprite.setDepth(LANDED_DEPTH);

            const crushesPlayer =
                distance(rock.sprite, this.ctx.playerPosition()) < TILE_SIZE * 0.55 &&
                !this.ctx.isPlayerJumping();
            if (crushesPlayer) {
                this.ctx.hurtPlayer(ROCK_LAND_DAMAGE, true, 'Rock hit', 'rock');
                this.removeFallingRock(index);
            }
        }
    }

    private updateLaunched(delta: number): void {
        for (let i = this.launchedRocks.length - 1; i >= 0; i--) {
            const rock = this.launchedRocks[i];
            const step = LAUNCHED_ROCK_SPEED * delta;
            rock.sprite.setPosition(
                rock.sprite.x + rock.direction.x * step,
                rock.sprite.y + rock.direction.y * step,
            );
            rock.distanceTraveled += step;

            const zombie = this.zombies.findZombieNear(rock.sprite, TILE_SIZE * 0.5);
            if (zombie) {
                this.zombies.damage(zombie);
                this.removeLaunchedRock(i);
                continue;
            }

            const cell = worldToCell(rock.sprite, TILE_SIZE);
            if (this.ctx.grid.isBreakableWall(cell)) {
                this.tiles.smashWall(cell);
                // The break sound only plays for the smash that opens the
                // passage through, i.e. the cell beyond is already floor.
                const beyond = { x: cell.x + rock.direction.x, y: cell.y + rock.direction.y };
                if (this.ctx.grid.isFloor(beyond.x, beyond.y)) {
                    this.ctx.playSound(SoundKeys.WallBroken);
                }
                this.ctx.setStatus('Wall smashed');
                this.removeLaunchedRock(i);
                continue;
            }

            if (rock.distanceTraveled >= LAUNCHED_ROCK_RANGE || !this.ctx.grid.isInside(cell.x, cell.y)) {
                this.removeLaunchedRock(i);
            }
        }
    }

    private spawnCluster(): void {
        const targetCount = this.ctx.rng.intBetween(
            getRockClusterMin(this.ctx.level),
            getRockClusterMax(this.ctx.level),
        );
        let spawned = 0;

        for (const cell of this.getFallCandidates()) {
            if (this.trySpawnAt(cell)) {
                spawned++;
                if (spawned >= targetCount) {
                    break;
                }
            }
        }

        if (spawned < targetCount) {
            const fallback = this.ctx.getOpenRoomCells(0);
            shuffle(fallback, this.ctx.rng);
            for (const cell of fallback) {
                if (this.trySpawnAt(cell)) {
                    spawned++;
                    if (spawned >= targetCount) {
                        break;
                    }
                }
            }
        }

        if (spawned > 0) {
            this.ctx.setStatus('Rocks falling');
        }
    }

    private trySpawnAt(cell: Cell): boolean {
        if (!this.ctx.grid.isFloor(cell.x, cell.y) || this.ctx.isOccupied(cell, false)) {
            return false;
        }

        const target = tileCenter(cell, TILE_SIZE);
        const sprite = addWorldImage(
            this.ctx.gameScene,
            TextureKeys.Hazards,
            HazardFrame.Rock,
            { x: target.x, y: target.y - FALL_START_HEIGHT },
            TILE_SIZE * 0.78,
            FALLING_DEPTH,
        ).setAlpha(0.45);

        this.fallingRocks.push({ cell, sprite, fallTimer: 0, landed: false });
        return true;
    }

    /** Floor cells within the cluster radius of the player, closest ring first. */
    private getFallCandidates(): Cell[] {
        const playerCell = this.ctx.playerCell();
        const closeCells: Cell[] = [];
        const outerCells: Cell[] = [];

        for (let dx = -ROCK_CLUSTER_RADIUS; dx <= ROCK_CLUSTER_RADIUS; dx++) {
            for (let dy = -ROCK_CLUSTER_RADIUS; dy <= ROCK_CLUSTER_RADIUS; dy++) {
                const cell = { x: playerCell.x + dx, y: playerCell.y + dy };
                const manhattan = Math.abs(dx) + Math.abs(dy);
                if (manhattan > ROCK_CLUSTER_RADIUS || !this.ctx.grid.isFloor(cell.x, cell.y)) {
                    continue;
                }

                (manhattan <= 2 ? closeCells : outerCells).push(cell);
            }
        }

        shuffle(closeCells, this.ctx.rng);
        shuffle(outerCells, this.ctx.rng);
        return closeCells.concat(outerCells);
    }

    private removeFallingRock(index: number): void {
        this.fallingRocks[index].sprite.destroy();
        this.fallingRocks.splice(index, 1);
    }

    private removeLaunchedRock(index: number): void {
        this.launchedRocks[index].sprite.destroy();
        this.launchedRocks.splice(index, 1);
    }
}
