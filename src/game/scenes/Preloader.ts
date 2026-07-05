import * as Phaser from 'phaser';
import { SOUND_FILES } from '../audio';
import { SceneKeys } from '../sceneKeys';
import { HAZARD_ATLAS_CELL, MAZE_ATLAS_CELL, TextureKeys } from '../textures';

export class Preloader extends Phaser.Scene {
    constructor() {
        super(SceneKeys.Preloader);
    }

    preload(): void {
        this.showProgressBar();

        this.load.spritesheet(TextureKeys.Maze, 'assets/maze_atlas.png', {
            frameWidth: MAZE_ATLAS_CELL,
            frameHeight: MAZE_ATLAS_CELL,
        });
        this.load.spritesheet(TextureKeys.Hazards, 'assets/hazard_items_atlas.png', {
            frameWidth: HAZARD_ATLAS_CELL,
            frameHeight: HAZARD_ATLAS_CELL,
        });
        this.load.image(TextureKeys.Portal, 'assets/portal.png');
        this.load.image(TextureKeys.Zombie, 'assets/zombie.png');

        for (const [key, path] of Object.entries(SOUND_FILES)) {
            this.load.audio(key, [`${path}.ogg`, `${path}.m4a`]);
        }
    }

    create(): void {
        this.scene.start(SceneKeys.MainMenu);
    }

    private showProgressBar(): void {
        const centerX = this.scale.width / 2;
        const centerY = this.scale.height / 2;
        const barWidth = Math.min(400, this.scale.width * 0.7);

        this.add.rectangle(centerX, centerY, barWidth, 24).setStrokeStyle(1, 0xffffff);
        const fill = this.add.rectangle(centerX - barWidth / 2 + 2, centerY, 4, 20, 0xffffff);

        this.load.on(Phaser.Loader.Events.PROGRESS, (progress: number) => {
            fill.width = 4 + (barWidth - 8) * progress;
        });
    }
}
