import * as Phaser from 'phaser';
import { Vec2 } from '../core/types';

const RADIUS = 34;
const NEEDLE_COLOR = 0xb8ffe6;
const RING_COLOR = 0x2ee6c7;

/** Circular compass whose needle points from the player toward the portal. */
export class PortalCompass {
    private readonly graphics: Phaser.GameObjects.Graphics;
    private center: Vec2 = { x: 0, y: 0 };

    constructor(scene: Phaser.Scene) {
        this.graphics = scene.add.graphics().setDepth(1000);
    }

    setCenter(x: number, y: number): void {
        this.center = { x, y };
    }

    draw(direction: Vec2): void {
        const length = Math.hypot(direction.x, direction.y);
        const dir = length > 0 ? { x: direction.x / length, y: direction.y / length } : { x: 1, y: 0 };
        const end = { x: this.center.x + dir.x * RADIUS, y: this.center.y + dir.y * RADIUS };
        const perp = { x: -dir.y, y: dir.x };

        const g = this.graphics;
        g.clear();
        g.fillStyle(0x0a0d12, 0.78);
        g.fillCircle(this.center.x, this.center.y, RADIUS + 10);
        g.lineStyle(2, RING_COLOR, 0.45);
        g.strokeCircle(this.center.x, this.center.y, RADIUS + 9);
        g.lineStyle(4, NEEDLE_COLOR, 1);
        g.lineBetween(this.center.x, this.center.y, end.x, end.y);
        g.fillStyle(NEEDLE_COLOR, 1);
        g.fillTriangle(
            end.x + dir.x * 10,
            end.y + dir.y * 10,
            end.x - dir.x * 10 + perp.x * 7,
            end.y - dir.y * 10 + perp.y * 7,
            end.x - dir.x * 10 - perp.x * 7,
            end.y - dir.y * 10 - perp.y * 7,
        );
        g.fillCircle(this.center.x, this.center.y, 4);
    }
}
