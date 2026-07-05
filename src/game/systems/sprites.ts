import * as Phaser from 'phaser';
import { Vec2 } from '../core/types';

/** Adds a square-fit image at a world position with the given display size and depth. */
export function addWorldImage(
    scene: Phaser.Scene,
    texture: string,
    frame: number | undefined,
    position: Vec2,
    displaySize: number,
    depth: number,
): Phaser.GameObjects.Image {
    return scene.add
        .image(position.x, position.y, texture, frame)
        .setDisplaySize(displaySize, displaySize)
        .setDepth(depth);
}
