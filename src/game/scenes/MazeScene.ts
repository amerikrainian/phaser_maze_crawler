import * as Phaser from 'phaser';
import {
    APPLE_HEAL_AMOUNT,
    CAMERA_ZOOM,
    EXPLOSION_DAMAGE,
    JUMP_DURATION,
    MAP_HEIGHT,
    MAP_WIDTH,
    MATH_CHALLENGE_DURATION,
    MATH_WRONG_DAMAGE,
    MAX_HEALTH_UPGRADE_AMOUNT,
    PLAYER_RADIUS,
    PLAYER_SPEED,
    PORTAL_TRIGGER_DISTANCE,
    STARTING_MAX_HEALTH,
    TILE_SIZE,
} from '../constants';
import {
    AMBIENCE_KEYS,
    AMBIENCE_VOLUME,
    DEATH_SOUNDS,
    DeathCause,
    SoundKey,
    SoundKeys,
} from '../audio';
import { FloorGrid, tileCenter, worldToCell } from '../core/grid';
import { generateMaze } from '../core/mazeGenerator';
import { createMathChallenge } from '../core/mathChallenge';
import { moveWithCollision } from '../core/movement';
import { PlayerStatus } from '../core/playerStatus';
import { createRandomRng, createSeededRng, Rng, shuffle } from '../core/rng';
import { Cell, CellRect, ChestContent, distance, Vec2 } from '../core/types';
import { setDebugState, setWarpHandler } from '../debug';
import { createHudState, GameEvents, HUD_STATE_KEY, HudState } from '../events';
import { SceneKeys } from '../sceneKeys';
import { ChestSystem, OpenedChest } from '../systems/ChestSystem';
import { MazeContext } from '../systems/context';
import { EffectSystem } from '../systems/EffectSystem';
import { RockSystem } from '../systems/RockSystem';
import { SpikeSystem } from '../systems/SpikeSystem';
import { addWorldImage } from '../systems/sprites';
import { TileRenderer } from '../systems/TileRenderer';
import { ZombieSystem } from '../systems/ZombieSystem';
import { HazardFrame, MazeFrame, TextureKeys } from '../textures';
import { HudScene } from './HudScene';

export interface MazeSceneData {
    level?: number;
    maxHealth?: number;
    rocksHeld?: number;
}

const PLAYER_DEPTH = 10;
const PLAYER_JUMP_DEPTH = 16;
const PORTAL_DEPTH = 4;
const EXPLOSION_DEPTH = 12;
const APPLE_EFFECT_DEPTH = 11;
const EFFECT_LIFETIME = 0.55;
const DEATH_TRANSITION_DELAY_MS = 900;
const JOYSTICK_DEAD_ZONE = 0.15;

const TINT_DEAD = 0x808080;
const TINT_INVINCIBLE = 0xffeb6b;
const TINT_CURSED = 0xb88cff;
const TINT_NORMAL = 0xffffff;

export class MazeScene extends Phaser.Scene implements MazeContext {
    grid!: FloorGrid;
    rooms!: CellRect[];
    rng!: Rng;
    level = 1;

    private status!: PlayerStatus;
    private player!: Phaser.GameObjects.Image;
    private playerBaseScale = { x: 1, y: 1 };
    private facing: Cell = { x: 0, y: 1 };
    private rocksHeld = 0;
    private jumpTimer = 0;
    private isDead = false;

    private portal?: Phaser.GameObjects.Image;
    private portalCell?: Cell;

    private tiles!: TileRenderer;
    private effects!: EffectSystem;
    private spikes!: SpikeSystem;
    private chests!: ChestSystem;
    private zombies!: ZombieSystem;
    private rocks!: RockSystem;

    private hudState!: HudState;
    private mathActive = false;
    private mathTimer = 0;
    private mathAnswer = 0;
    private mathChestPosition: Vec2 = { x: 0, y: 0 };

    constructor() {
        super(SceneKeys.Maze);
    }

    create(data: MazeSceneData): void {
        this.level = data.level ?? 1;
        this.rng = this.createRng();
        this.status = new PlayerStatus(data.maxHealth ?? STARTING_MAX_HEALTH);
        this.rocksHeld = data.rocksHeld ?? 0;
        this.isDead = false;
        this.mathActive = false;
        this.jumpTimer = 0;
        this.facing = { x: 0, y: 1 };
        this.portal = undefined;
        this.portalCell = undefined;

        const layout = generateMaze(MAP_WIDTH, MAP_HEIGHT, this.rng);
        this.grid = layout.grid;
        this.rooms = layout.rooms;

        this.tiles = new TileRenderer(this, this.grid);
        this.tiles.buildAll();

        this.player = addWorldImage(
            this,
            TextureKeys.Maze,
            MazeFrame.Player,
            tileCenter(layout.startCell, TILE_SIZE),
            TILE_SIZE * 0.9,
            PLAYER_DEPTH,
        );
        this.playerBaseScale = { x: this.player.scaleX, y: this.player.scaleY };

        this.effects = new EffectSystem();
        this.spikes = new SpikeSystem(this);
        this.chests = new ChestSystem(this);
        this.zombies = new ZombieSystem(this);
        this.rocks = new RockSystem(this, this.tiles, this.zombies, () => {
            this.rocksHeld++;
        });

        this.spikes.spawnAll();
        this.chests.spawnAll();
        this.spawnPortal();
        if (this.portalCell) {
            this.zombies.spawnAroundPortal(this.portalCell);
        }

        // A death sound may still be running after a restart from the game
        // over screen; the level-clear jingle is left to ring across levels.
        for (const key of Object.values(DEATH_SOUNDS)) {
            this.sound.removeByKey(key);
        }
        this.startAmbience();

        this.cameras.main.startFollow(this.player);
        this.updateZoom();
        this.scale.on(Phaser.Scale.Events.RESIZE, this.updateZoom, this);

        this.hudState = createHudState();
        this.hudState.status = `Maze Level ${this.level}`;
        this.registry.set(HUD_STATE_KEY, this.hudState);
        if (!this.scene.isActive(SceneKeys.Hud)) {
            this.scene.launch(SceneKeys.Hud);
        }

        this.game.events.on(GameEvents.MathAnswer, this.onMathAnswer, this);
        this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
            this.game.events.off(GameEvents.MathAnswer, this.onMathAnswer, this);
            this.scale.off(Phaser.Scale.Events.RESIZE, this.updateZoom, this);
        });

        // Deterministic runs double as test runs, so allow tests to reposition
        // the player (e.g. to exercise the portal without a full crossing).
        setWarpHandler(
            this.isSeededRun()
                ? (x, y) => {
                      if (this.grid.isFloor(x, y)) {
                          const target = tileCenter({ x, y }, TILE_SIZE);
                          this.player.setPosition(target.x, target.y);
                      }
                  }
                : undefined,
        );

        setDebugState(() => ({
            scene: 'maze',
            level: this.level,
            health: this.status.health,
            maxHealth: this.status.maxHealth,
            rocks: this.rocksHeld,
            dead: this.isDead,
            mathActive: this.mathActive,
            playerCell: this.playerCell(),
            portalCell: this.portalCell,
        }));
    }

    update(_time: number, deltaMs: number): void {
        // Clamp so a background tab does not produce one giant physics step.
        const delta = Math.min(deltaMs / 1000, 0.1);

        if (this.isDead) {
            return;
        }

        this.syncHud();

        if (this.mathActive) {
            this.updateMathChallenge(delta);
            return;
        }

        const hud = this.scene.get(SceneKeys.Hud) as HudScene;
        this.movePlayer(delta, hud);
        this.updateJump(delta, hud);
        this.updatePlayerStatus(delta);
        this.spikes.update(delta);
        this.rocks.update(delta);
        this.zombies.update(delta);
        this.effects.update(delta);
        this.handleAction(hud);
        this.checkPortal();
        this.updatePlayerTint();
    }

    // --- MazeContext implementation (used by the entity systems) ---

    get gameScene(): Phaser.Scene {
        return this;
    }

    playerPosition(): Vec2 {
        return { x: this.player.x, y: this.player.y };
    }

    playerCell(): Cell {
        return worldToCell(this.player, TILE_SIZE);
    }

    isPlayerJumping(): boolean {
        return this.jumpTimer > 0;
    }

    hurtPlayer(amount: number, outsideSource: boolean, statusText: string, cause: DeathCause = 'generic'): void {
        if (this.isDead) {
            return;
        }

        this.status.hurt(amount, outsideSource);
        this.setStatus(statusText);
        if (this.status.isDead) {
            this.die(cause);
        }
    }

    setStatus(text: string): void {
        this.hudState.status = text;
    }

    playSound(key: SoundKey): void {
        this.sound.play(key);
    }

    isOccupied(cell: Cell, keepClearOfPlayer = true): boolean {
        if (
            this.chests.occupies(cell) ||
            this.spikes.occupies(cell) ||
            this.rocks.occupies(cell) ||
            this.zombies.occupies(cell)
        ) {
            return true;
        }

        if (this.portalCell && this.portalCell.x === cell.x && this.portalCell.y === cell.y) {
            return true;
        }

        return (
            keepClearOfPlayer &&
            distance(tileCenter(cell, TILE_SIZE), this.playerPosition()) < TILE_SIZE * 1.5
        );
    }

    getOpenRoomCells(minimumPlayerDistance: number): Cell[] {
        const candidates: Cell[] = [];
        const playerPosition = this.playerPosition();

        for (const room of this.rooms) {
            for (let x = room.x + 1; x < room.x + room.width - 1; x++) {
                for (let y = room.y + 1; y < room.y + room.height - 1; y++) {
                    if (
                        this.grid.isFloor(x, y) &&
                        distance(tileCenter({ x, y }, TILE_SIZE), playerPosition) > minimumPlayerDistance
                    ) {
                        candidates.push({ x, y });
                    }
                }
            }
        }

        return candidates;
    }

    // --- Player ---

    private movePlayer(delta: number, hud: HudScene): void {
        const input = hud.getMoveVector();
        const length = Math.hypot(input.x, input.y);
        if (length < JOYSTICK_DEAD_ZONE) {
            return;
        }

        this.updateFacing(input);
        const movement = {
            x: (input.x / length) * PLAYER_SPEED * delta,
            y: (input.y / length) * PLAYER_SPEED * delta,
        };
        const resolved = moveWithCollision(this.grid, this.player, movement, PLAYER_RADIUS, TILE_SIZE);
        this.player.setPosition(resolved.x, resolved.y);
    }

    private updateFacing(input: Vec2): void {
        if (Math.abs(input.x) > Math.abs(input.y)) {
            this.facing = { x: input.x < 0 ? -1 : 1, y: 0 };
        } else {
            this.facing = { x: 0, y: input.y < 0 ? -1 : 1 };
        }

        this.player.setRotation(Math.atan2(this.facing.y, this.facing.x) - Math.PI / 2);
    }

    private updateJump(delta: number, hud: HudScene): void {
        if (hud.jumpJustPressed() && this.jumpTimer <= 0) {
            this.jumpTimer = JUMP_DURATION;
            this.setStatus('Jump');
        }

        if (this.jumpTimer > 0) {
            this.jumpTimer = Math.max(0, this.jumpTimer - delta);
            const arc = Math.sin((this.jumpTimer / JUMP_DURATION) * Math.PI);
            this.player.setScale(
                this.playerBaseScale.x * (1 + arc * 0.22),
                this.playerBaseScale.y * (1 + arc * 0.22),
            );
            this.player.setDepth(PLAYER_JUMP_DEPTH);
        } else {
            this.player.setScale(this.playerBaseScale.x, this.playerBaseScale.y);
            this.player.setDepth(PLAYER_DEPTH);
        }
    }

    private updatePlayerStatus(delta: number): void {
        for (const event of this.status.update(delta)) {
            switch (event) {
                case 'died':
                    this.die('generic');
                    return;
                case 'curse-faded':
                    this.setStatus('Curse faded');
                    break;
                case 'invincibility-faded':
                    this.setStatus('Invincibility faded');
                    break;
                case 'curse-tick':
                    break;
            }
        }
    }

    private updatePlayerTint(): void {
        const tint = this.isDead
            ? TINT_DEAD
            : this.status.isInvincible
              ? TINT_INVINCIBLE
              : this.status.isCursed
                ? TINT_CURSED
                : TINT_NORMAL;
        this.player.setTint(tint);
    }

    private die(cause: DeathCause): void {
        if (this.isDead) {
            return;
        }

        this.isDead = true;
        this.stopAmbience();
        this.playSound(DEATH_SOUNDS[cause]);
        this.setStatus('Game Over');
        this.updatePlayerTint();
        this.syncHud();
        this.time.delayedCall(DEATH_TRANSITION_DELAY_MS, () => {
            this.scene.stop(SceneKeys.Hud);
            this.scene.start(SceneKeys.GameOver, { level: this.level });
        });
    }

    // --- Actions ---

    private handleAction(hud: HudScene): void {
        if (this.isDead || !hud.actionJustPressed()) {
            return;
        }

        const spike = this.spikes.findNearestInteractable();
        if (spike && this.rocksHeld > 0) {
            this.rocksHeld--;
            this.spikes.smash(spike);
            return;
        }

        const chest = this.chests.findNearestOpenable();
        if (chest) {
            this.applyChestContent(this.chests.open(chest));
            return;
        }

        if (this.rocksHeld > 0) {
            this.rocksHeld--;
            this.rocks.launch(this.facing);
        }
    }

    private applyChestContent(opened: OpenedChest): void {
        switch (opened.content) {
            case ChestContent.Explosive:
                this.spawnExplosion(opened.position);
                this.hurtPlayer(EXPLOSION_DAMAGE, true, 'Boom');
                break;
            case ChestContent.Apple:
                this.effects.add(
                    addWorldImage(
                        this,
                        TextureKeys.Hazards,
                        HazardFrame.Apple,
                        opened.position,
                        TILE_SIZE * 0.7,
                        APPLE_EFFECT_DEPTH,
                    ),
                    EFFECT_LIFETIME,
                );
                this.status.heal(APPLE_HEAL_AMOUNT);
                this.playSound(SoundKeys.Apple);
                this.setStatus('Apple');
                break;
            case ChestContent.Teleport:
                this.teleportPlayer();
                this.playSound(SoundKeys.Teleport);
                this.setStatus('Teleported');
                break;
            case ChestContent.Curse:
                this.status.applyCurse();
                this.playSound(SoundKeys.Cursed);
                this.setStatus('Cursed');
                break;
            case ChestContent.Math:
                this.startMathChallenge(opened.position);
                return;
            case ChestContent.MaxHealthUpgrade:
                this.status.increaseMaxHealth(MAX_HEALTH_UPGRADE_AMOUNT);
                this.setStatus('Max health up');
                break;
            case ChestContent.Empty:
                this.setStatus('Empty');
                break;
        }

        this.chests.spawnReplacement();
    }

    private spawnExplosion(position: Vec2): void {
        this.playSound(SoundKeys.ChestExplode);
        this.effects.add(
            addWorldImage(
                this,
                TextureKeys.Maze,
                MazeFrame.Explosion,
                position,
                TILE_SIZE * 1.15,
                EXPLOSION_DEPTH,
            ),
            EFFECT_LIFETIME,
        );
    }

    private teleportPlayer(): void {
        const candidates = this.getOpenRoomCells(TILE_SIZE * 6);
        shuffle(candidates, this.rng);

        for (const cell of candidates) {
            if (!this.isOccupied(cell, false)) {
                const target = tileCenter(cell, TILE_SIZE);
                this.player.setPosition(target.x, target.y);
                this.jumpTimer = 0;
                return;
            }
        }
    }

    // --- Math challenge ---

    private startMathChallenge(chestPosition: Vec2): void {
        const challenge = createMathChallenge(this.rng);
        this.mathActive = true;
        this.mathTimer = MATH_CHALLENGE_DURATION;
        this.mathAnswer = challenge.answer;
        this.mathChestPosition = chestPosition;
        this.setStatus('Solve it');
        this.game.events.emit(GameEvents.MathOpen, { question: challenge.question });
        this.game.events.emit(GameEvents.MathTick, this.mathTimer);
    }

    private updateMathChallenge(delta: number): void {
        this.mathTimer = Math.max(0, this.mathTimer - delta);
        this.game.events.emit(GameEvents.MathTick, this.mathTimer);
        if (this.mathTimer <= 0) {
            this.resolveMathChallenge(false);
        }
    }

    private onMathAnswer(answer: number): void {
        if (this.mathActive) {
            this.resolveMathChallenge(answer === this.mathAnswer);
        }
    }

    private resolveMathChallenge(correct: boolean): void {
        this.mathActive = false;
        this.game.events.emit(GameEvents.MathClose);

        if (correct) {
            this.status.heal(this.status.maxHealth);
            this.status.applyInvincibility();
            this.playSound(SoundKeys.MathCorrect);
            this.setStatus('Correct');
        } else {
            this.spawnExplosion(this.mathChestPosition);
            this.hurtPlayer(MATH_WRONG_DAMAGE, true, 'Wrong');
        }

        this.chests.spawnReplacement();
    }

    // --- Portal ---

    private spawnPortal(): void {
        let candidates = this.getOpenRoomCells(TILE_SIZE * 15);
        if (candidates.length === 0) {
            candidates = this.getOpenRoomCells(TILE_SIZE * 8);
        }

        const playerPosition = this.playerPosition();
        candidates.sort(
            (a, b) =>
                distance(tileCenter(b, TILE_SIZE), playerPosition) -
                distance(tileCenter(a, TILE_SIZE), playerPosition),
        );

        for (const cell of candidates) {
            if (this.isOccupied(cell)) {
                continue;
            }

            this.portalCell = cell;
            this.portal = addWorldImage(
                this,
                TextureKeys.Portal,
                undefined,
                tileCenter(cell, TILE_SIZE),
                TILE_SIZE * 1.25,
                PORTAL_DEPTH,
            );
            return;
        }
    }

    private checkPortal(): void {
        if (this.isDead || !this.portal) {
            return;
        }

        if (distance(this.player, this.portal) <= PORTAL_TRIGGER_DISTANCE) {
            this.playSound(SoundKeys.LevelClear);
            this.scene.restart({
                level: this.level + 1,
                maxHealth: this.status.maxHealth,
                rocksHeld: this.rocksHeld,
            } satisfies MazeSceneData);
        }
    }

    // --- Audio ---

    /** Keeps whatever ambience is already looping (level transitions), otherwise starts one. */
    private startAmbience(): void {
        if (AMBIENCE_KEYS.some((key) => this.sound.get(key)?.isPlaying)) {
            return;
        }

        const key = AMBIENCE_KEYS[this.rng.intBetween(0, AMBIENCE_KEYS.length - 1)];
        this.sound.play(key, { loop: true, volume: AMBIENCE_VOLUME });
    }

    private stopAmbience(): void {
        for (const key of AMBIENCE_KEYS) {
            this.sound.removeByKey(key);
        }
    }

    // --- HUD / camera ---

    private syncHud(): void {
        this.hudState.health = this.status.health;
        this.hudState.maxHealth = this.status.maxHealth;
        this.hudState.rocks = this.rocksHeld;
        this.hudState.level = this.level;
        if (this.portal) {
            this.hudState.compassDx = this.portal.x - this.player.x;
            this.hudState.compassDy = this.portal.y - this.player.y;
        }
    }

    private updateZoom(): void {
        const minDimension = Math.min(this.scale.width, this.scale.height);
        this.cameras.main.setZoom(minDimension < 520 ? 1.0 : CAMERA_ZOOM);
    }

    /** Seeded runs (`?seed=123`) make levels reproducible for testing. */
    private createRng(): Rng {
        const seed = this.getSeedParam();
        return seed !== null ? createSeededRng(seed + this.level * 7919) : createRandomRng();
    }

    private isSeededRun(): boolean {
        return this.getSeedParam() !== null;
    }

    private getSeedParam(): number | null {
        const seedParam = new URLSearchParams(window.location.search).get('seed');
        if (seedParam === null || seedParam === '' || Number.isNaN(Number(seedParam))) {
            return null;
        }

        return Number(seedParam);
    }
}
