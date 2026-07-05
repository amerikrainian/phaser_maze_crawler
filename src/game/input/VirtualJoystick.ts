import * as Phaser from 'phaser';
import { Vec2 } from '../core/types';

const JOYSTICK_RADIUS = 64;
const THUMB_RADIUS = 26;

/**
 * Floating touch joystick: appears where the finger lands inside the capture
 * zone (the left part of the screen) and reports a direction vector until the
 * finger lifts.
 */
export class VirtualJoystick {
    readonly vector: Vec2 = { x: 0, y: 0 };

    private readonly base: Phaser.GameObjects.Arc;
    private readonly thumb: Phaser.GameObjects.Arc;
    private pointerId: number | null = null;
    private origin: Vec2 = { x: 0, y: 0 };
    private captureZone: (x: number, y: number) => boolean;

    constructor(
        private readonly scene: Phaser.Scene,
        captureZone: (x: number, y: number) => boolean,
    ) {
        this.captureZone = captureZone;

        this.base = scene.add
            .circle(0, 0, JOYSTICK_RADIUS, 0xffffff, 0.08)
            .setStrokeStyle(2, 0xffffff, 0.35)
            .setScrollFactor(0)
            .setDepth(1000)
            .setVisible(false);
        this.thumb = scene.add
            .circle(0, 0, THUMB_RADIUS, 0xffffff, 0.28)
            .setScrollFactor(0)
            .setDepth(1001)
            .setVisible(false);

        scene.input.on(Phaser.Input.Events.POINTER_DOWN, this.onPointerDown, this);
        scene.input.on(Phaser.Input.Events.POINTER_MOVE, this.onPointerMove, this);
        scene.input.on(Phaser.Input.Events.POINTER_UP, this.onPointerUp, this);
        scene.events.once(Phaser.Scenes.Events.SHUTDOWN, this.destroy, this);
    }

    private onPointerDown(pointer: Phaser.Input.Pointer): void {
        if (this.pointerId !== null || !this.captureZone(pointer.x, pointer.y)) {
            return;
        }

        this.pointerId = pointer.id;
        this.origin = { x: pointer.x, y: pointer.y };
        this.base.setPosition(pointer.x, pointer.y).setVisible(true);
        this.thumb.setPosition(pointer.x, pointer.y).setVisible(true);
        this.updateVector(pointer);
    }

    private onPointerMove(pointer: Phaser.Input.Pointer): void {
        if (pointer.id === this.pointerId) {
            this.updateVector(pointer);
        }
    }

    private onPointerUp(pointer: Phaser.Input.Pointer): void {
        if (pointer.id !== this.pointerId) {
            return;
        }

        this.pointerId = null;
        this.vector.x = 0;
        this.vector.y = 0;
        this.base.setVisible(false);
        this.thumb.setVisible(false);
    }

    private updateVector(pointer: Phaser.Input.Pointer): void {
        const dx = pointer.x - this.origin.x;
        const dy = pointer.y - this.origin.y;
        const length = Math.hypot(dx, dy);
        const clamped = Math.min(length, JOYSTICK_RADIUS);

        if (length > 0) {
            this.vector.x = (dx / length) * (clamped / JOYSTICK_RADIUS);
            this.vector.y = (dy / length) * (clamped / JOYSTICK_RADIUS);
            this.thumb.setPosition(
                this.origin.x + (dx / length) * clamped,
                this.origin.y + (dy / length) * clamped,
            );
        } else {
            this.vector.x = 0;
            this.vector.y = 0;
            this.thumb.setPosition(this.origin.x, this.origin.y);
        }
    }

    private destroy(): void {
        this.scene.input.off(Phaser.Input.Events.POINTER_DOWN, this.onPointerDown, this);
        this.scene.input.off(Phaser.Input.Events.POINTER_MOVE, this.onPointerMove, this);
        this.scene.input.off(Phaser.Input.Events.POINTER_UP, this.onPointerUp, this);
    }
}
