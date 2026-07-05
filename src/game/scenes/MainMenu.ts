import * as Phaser from 'phaser';
import { setDebugState } from '../debug';
import { SceneKeys } from '../sceneKeys';

export class MainMenu extends Phaser.Scene {
    constructor() {
        super(SceneKeys.MainMenu);
    }

    create(): void {
        setDebugState(() => ({ scene: 'menu' }));
        this.layout();
        this.scale.on(Phaser.Scale.Events.RESIZE, this.layout, this);
        this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
            this.scale.off(Phaser.Scale.Events.RESIZE, this.layout, this);
        });

        this.input.keyboard?.once('keydown', () => this.startGame());
        this.input.once(Phaser.Input.Events.POINTER_DOWN, () => this.startGame());
    }

    private startGame(): void {
        this.scene.start(SceneKeys.Maze);
    }

    private layout(): void {
        const centerX = this.scale.width / 2;
        const centerY = this.scale.height / 2;
        this.children.removeAll(true);

        this.add
            .text(centerX, centerY - 130, 'MAZE CRAWLER', {
                fontFamily: 'sans-serif',
                fontSize: '48px',
                color: '#b8ffe6',
                fontStyle: 'bold',
            })
            .setOrigin(0.5);

        const instructions = [
            'Find the portal. Zombies guard it.',
            '',
            'Move: arrows / WASD / left-side joystick',
            'Jump over hazards: Space / JUMP',
            'Open chests & throw rocks: Enter / E / ACT',
            'Pick up fallen rocks to fight back.',
        ];
        this.add
            .text(centerX, centerY - 20, instructions, {
                fontFamily: 'sans-serif',
                fontSize: '18px',
                color: '#d1e0f2',
                align: 'center',
            })
            .setOrigin(0.5);

        this.add
            .text(centerX, centerY + 110, 'Tap or press any key to start', {
                fontFamily: 'sans-serif',
                fontSize: '22px',
                color: '#ffe6a6',
            })
            .setOrigin(0.5);
    }
}
