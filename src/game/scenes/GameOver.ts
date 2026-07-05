import * as Phaser from 'phaser';
import { setDebugState } from '../debug';
import { SceneKeys } from '../sceneKeys';

export interface GameOverData {
    level?: number;
}

/** Delay before accepting input, so a tap from the death moment doesn't skip this screen. */
const INPUT_GRACE_MS = 300;

export class GameOver extends Phaser.Scene {
    constructor() {
        super(SceneKeys.GameOver);
    }

    create(data: GameOverData): void {
        setDebugState(() => ({ scene: 'gameover', level: data.level ?? 1 }));

        const centerX = this.scale.width / 2;
        const centerY = this.scale.height / 2;

        this.add
            .text(centerX, centerY - 80, 'GAME OVER', {
                fontFamily: 'sans-serif',
                fontSize: '52px',
                color: '#f26b6b',
                fontStyle: 'bold',
            })
            .setOrigin(0.5);
        this.add
            .text(centerX, centerY, `You reached level ${data.level ?? 1}`, {
                fontFamily: 'sans-serif',
                fontSize: '22px',
                color: '#d1e0f2',
            })
            .setOrigin(0.5);
        this.add
            .text(centerX, centerY + 90, 'Tap or press any key to play again', {
                fontFamily: 'sans-serif',
                fontSize: '20px',
                color: '#ffe6a6',
            })
            .setOrigin(0.5);

        this.time.delayedCall(INPUT_GRACE_MS, () => {
            this.input.keyboard?.once('keydown', () => this.restart());
            this.input.once(Phaser.Input.Events.POINTER_DOWN, () => this.restart());
        });
    }

    private restart(): void {
        this.scene.start(SceneKeys.Maze);
    }
}
