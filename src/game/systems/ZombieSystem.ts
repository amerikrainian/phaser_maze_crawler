import * as Phaser from 'phaser';
import {
    TILE_SIZE,
    ZOMBIE_BITE_DAMAGE,
    ZOMBIE_BITE_INTERVAL,
    ZOMBIE_BITE_RANGE,
    ZOMBIE_PORTAL_SPAWN_RADIUS,
    ZOMBIE_RADIUS,
    ZOMBIE_SIGHT_RANGE,
    ZOMBIE_SPEED,
    ZOMBIE_WANDER_SPEED,
} from '../constants';
import { tileCenter, worldToCell } from '../core/grid';
import { getZombieCount } from '../core/difficulty';
import { hasLineOfSight } from '../core/lineOfSight';
import { moveWithCollision } from '../core/movement';
import { shuffle } from '../core/rng';
import { CARDINAL_DIRECTIONS, Cell, cellEquals, distance, Vec2 } from '../core/types';
import { TextureKeys } from '../textures';
import { MazeContext } from './context';
import { addWorldImage } from './sprites';

interface Zombie {
    sprite: Phaser.GameObjects.Image;
    health: number;
    wanderDirection: Vec2;
    wanderTimer: number;
    chompTimer: number;
}

const ZOMBIE_DEPTH = 9;
const HIT_TINT = 0xffb8b8;

export class ZombieSystem {
    private readonly zombies: Zombie[] = [];

    constructor(private readonly ctx: MazeContext) {}

    /** Zombies guard the portal: spawn in a ring around it, away from the player. */
    spawnAroundPortal(portalCell: Cell): void {
        const candidates = this.getSpawnCandidates(portalCell);
        const count = Math.min(getZombieCount(this.ctx.level), candidates.length);
        let spawned = 0;

        for (const cell of candidates) {
            if (this.ctx.isOccupied(cell)) {
                continue;
            }

            const sprite = addWorldImage(
                this.ctx.gameScene,
                TextureKeys.Zombie,
                undefined,
                tileCenter(cell, TILE_SIZE),
                TILE_SIZE * 0.95,
                ZOMBIE_DEPTH,
            );
            this.zombies.push({
                sprite,
                health: this.ctx.rng.intBetween(1, 3),
                wanderDirection: this.randomCardinalDirection(),
                wanderTimer: this.ctx.rng.floatBetween(0.6, 1.8),
                chompTimer: this.ctx.rng.floatBetween(0.15, ZOMBIE_BITE_INTERVAL),
            });

            spawned++;
            if (spawned >= count) {
                return;
            }
        }
    }

    update(delta: number): void {
        const playerPosition = this.ctx.playerPosition();

        for (const zombie of this.zombies) {
            const toPlayer = {
                x: playerPosition.x - zombie.sprite.x,
                y: playerPosition.y - zombie.sprite.y,
            };
            const distanceToPlayer = Math.hypot(toPlayer.x, toPlayer.y);
            const canSeePlayer =
                distanceToPlayer <= ZOMBIE_SIGHT_RANGE &&
                hasLineOfSight(
                    this.ctx.grid,
                    worldToCell(zombie.sprite, TILE_SIZE),
                    worldToCell(playerPosition, TILE_SIZE),
                );

            if (canSeePlayer) {
                this.chase(zombie, toPlayer, distanceToPlayer, delta);
            } else {
                this.wander(zombie, delta);
            }
        }
    }

    /** First zombie within the radius of the given position, or null. */
    findZombieNear(position: Vec2, radius: number): Zombie | null {
        return this.zombies.find((zombie) => distance(zombie.sprite, position) <= radius) ?? null;
    }

    damage(zombie: Zombie): void {
        zombie.health--;
        if (zombie.health <= 0) {
            this.zombies.splice(this.zombies.indexOf(zombie), 1);
            zombie.sprite.destroy();
            this.ctx.setStatus('Zombie down');
            return;
        }

        zombie.sprite.setTint(HIT_TINT);
        this.ctx.setStatus('Zombie hit');
    }

    occupies(cell: Cell): boolean {
        return this.zombies.some((zombie) => cellEquals(worldToCell(zombie.sprite, TILE_SIZE), cell));
    }

    private chase(zombie: Zombie, toPlayer: Vec2, distanceToPlayer: number, delta: number): void {
        const direction =
            distanceToPlayer > 0
                ? { x: toPlayer.x / distanceToPlayer, y: toPlayer.y / distanceToPlayer }
                : { x: 0, y: 0 };
        this.tryMove(zombie, direction, ZOMBIE_SPEED, delta);
        faceSprite(zombie.sprite, direction);

        if (distanceToPlayer <= ZOMBIE_BITE_RANGE) {
            zombie.chompTimer -= delta;
            if (zombie.chompTimer <= 0) {
                this.ctx.hurtPlayer(ZOMBIE_BITE_DAMAGE, true, 'Zombie bite', 'zombie');
                zombie.chompTimer = ZOMBIE_BITE_INTERVAL;
            }
        } else {
            // Keep the next bite nearly ready while closing in.
            zombie.chompTimer = Math.min(zombie.chompTimer, 0.2);
        }
    }

    private wander(zombie: Zombie, delta: number): void {
        zombie.wanderTimer -= delta;
        if (zombie.wanderTimer <= 0) {
            zombie.wanderDirection = this.randomCardinalDirection();
            zombie.wanderTimer = this.ctx.rng.floatBetween(0.7, 2.0);
        }

        if (zombie.wanderDirection.x === 0 && zombie.wanderDirection.y === 0) {
            return;
        }

        if (!this.tryMove(zombie, zombie.wanderDirection, ZOMBIE_WANDER_SPEED, delta)) {
            zombie.wanderDirection = this.randomCardinalDirection();
            zombie.wanderTimer = this.ctx.rng.floatBetween(0.5, 1.3);
        }

        faceSprite(zombie.sprite, zombie.wanderDirection);
    }

    private tryMove(zombie: Zombie, direction: Vec2, speed: number, delta: number): boolean {
        const movement = { x: direction.x * speed * delta, y: direction.y * speed * delta };
        const resolved = moveWithCollision(this.ctx.grid, zombie.sprite, movement, ZOMBIE_RADIUS, TILE_SIZE);
        const moved = resolved.x !== zombie.sprite.x || resolved.y !== zombie.sprite.y;
        zombie.sprite.setPosition(resolved.x, resolved.y);
        return moved;
    }

    /** One of the four cardinal directions, or occasionally standstill. */
    private randomCardinalDirection(): Vec2 {
        const index = this.ctx.rng.intBetween(0, 4);
        return index < CARDINAL_DIRECTIONS.length
            ? { ...CARDINAL_DIRECTIONS[index] }
            : { x: 0, y: 0 };
    }

    /**
     * Ring of floor cells at manhattan distance [2, radius] from the portal,
     * excluding cells near the player; inner-ring cells are offered first.
     * Falls back to room cells sorted by distance to the portal.
     */
    private getSpawnCandidates(portalCell: Cell): Cell[] {
        const closeCells: Cell[] = [];
        const outerCells: Cell[] = [];
        const playerPosition = this.ctx.playerPosition();

        for (let dx = -ZOMBIE_PORTAL_SPAWN_RADIUS; dx <= ZOMBIE_PORTAL_SPAWN_RADIUS; dx++) {
            for (let dy = -ZOMBIE_PORTAL_SPAWN_RADIUS; dy <= ZOMBIE_PORTAL_SPAWN_RADIUS; dy++) {
                const cell = { x: portalCell.x + dx, y: portalCell.y + dy };
                const manhattan = Math.abs(dx) + Math.abs(dy);
                if (
                    manhattan < 2 ||
                    manhattan > ZOMBIE_PORTAL_SPAWN_RADIUS ||
                    !this.ctx.grid.isFloor(cell.x, cell.y)
                ) {
                    continue;
                }

                if (distance(tileCenter(cell, TILE_SIZE), playerPosition) < TILE_SIZE * 6) {
                    continue;
                }

                (manhattan <= 4 ? closeCells : outerCells).push(cell);
            }
        }

        shuffle(closeCells, this.ctx.rng);
        shuffle(outerCells, this.ctx.rng);
        const candidates = closeCells.concat(outerCells);
        if (candidates.length > 0) {
            return candidates;
        }

        const fallback = this.ctx.getOpenRoomCells(TILE_SIZE * 7);
        const portalCenter = tileCenter(portalCell, TILE_SIZE);
        fallback.sort(
            (a, b) =>
                distance(tileCenter(a, TILE_SIZE), portalCenter) -
                distance(tileCenter(b, TILE_SIZE), portalCenter),
        );
        return fallback;
    }
}

function faceSprite(sprite: Phaser.GameObjects.Image, direction: Vec2): void {
    if (direction.x !== 0 || direction.y !== 0) {
        sprite.setRotation(Math.atan2(direction.y, direction.x) - Math.PI / 2);
    }
}
