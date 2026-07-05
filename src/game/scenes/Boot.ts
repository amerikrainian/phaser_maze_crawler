import * as Phaser from 'phaser';
import { SceneKeys } from '../sceneKeys';

export class Boot extends Phaser.Scene {
    constructor() {
        super(SceneKeys.Boot);
    }

    create(): void {
        this.scene.start(SceneKeys.Preloader);
    }
}
