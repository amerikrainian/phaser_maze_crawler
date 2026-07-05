import * as Phaser from 'phaser';

interface Effect {
    sprite: Phaser.GameObjects.Image;
    lifetime: number;
}

/** Short-lived visual sprites (explosions, apple pop-ups). */
export class EffectSystem {
    private readonly effects: Effect[] = [];

    add(sprite: Phaser.GameObjects.Image, lifetime: number): void {
        this.effects.push({ sprite, lifetime });
    }

    update(delta: number): void {
        for (let i = this.effects.length - 1; i >= 0; i--) {
            const effect = this.effects[i];
            effect.lifetime -= delta;
            if (effect.lifetime <= 0) {
                effect.sprite.destroy();
                this.effects.splice(i, 1);
            }
        }
    }
}
