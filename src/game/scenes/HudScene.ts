import * as Phaser from 'phaser';
import { portalDirectionText } from '../core/compass';
import { Vec2 } from '../core/types';
import { createHudState, GameEvents, HUD_STATE_KEY, HudState } from '../events';
import { InputController } from '../input/InputController';
import { SceneKeys } from '../sceneKeys';
import { MathPanel } from '../ui/MathPanel';
import { PortalCompass } from '../ui/PortalCompass';

const BAR_WIDTH = 220;
const BAR_HEIGHT = 18;

/**
 * Screen-space overlay: health bar, status labels, portal compass, math panel,
 * and the touch controls. Runs alongside the maze scene and renders whatever
 * the maze scene last wrote into the shared HudState.
 */
export class HudScene extends Phaser.Scene {
    private controls?: InputController;
    private mathPanel?: MathPanel;
    private compass?: PortalCompass;
    private barGraphics!: Phaser.GameObjects.Graphics;
    private statusText!: Phaser.GameObjects.Text;
    private rocksText!: Phaser.GameObjects.Text;
    private levelText!: Phaser.GameObjects.Text;
    private compassLabel!: Phaser.GameObjects.Text;

    constructor() {
        super(SceneKeys.Hud);
    }

    create(): void {
        this.barGraphics = this.add.graphics().setDepth(1000);
        this.statusText = this.addLabel(18, 52, '#ffe6a6');
        this.rocksText = this.addLabel(18, 78, '#d1e0f2');
        this.levelText = this.addLabel(18, 104, '#a6ffeb');

        this.compass = new PortalCompass(this);
        this.compassLabel = this.add
            .text(0, 0, '', { fontFamily: 'sans-serif', fontSize: '16px', color: '#b8ffe6' })
            .setOrigin(0.5, 0)
            .setDepth(1000);

        this.controls = new InputController(this);
        this.mathPanel = new MathPanel(this);

        const gameEvents = this.game.events;
        gameEvents.on(GameEvents.MathOpen, this.onMathOpen, this);
        gameEvents.on(GameEvents.MathTick, this.onMathTick, this);
        gameEvents.on(GameEvents.MathClose, this.onMathClose, this);
        this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
            gameEvents.off(GameEvents.MathOpen, this.onMathOpen, this);
            gameEvents.off(GameEvents.MathTick, this.onMathTick, this);
            gameEvents.off(GameEvents.MathClose, this.onMathClose, this);
        });

        this.layout();
        this.scale.on(Phaser.Scale.Events.RESIZE, this.layout, this);
        this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
            this.scale.off(Phaser.Scale.Events.RESIZE, this.layout, this);
        });
    }

    update(): void {
        const state = this.registry.get(HUD_STATE_KEY) as HudState | undefined;
        this.render(state ?? createHudState());
    }

    // --- Input surface polled by the maze scene ---

    getMoveVector(): Vec2 {
        return this.controls?.getMoveVector() ?? { x: 0, y: 0 };
    }

    jumpJustPressed(): boolean {
        return this.controls?.jumpJustPressed() ?? false;
    }

    actionJustPressed(): boolean {
        return this.controls?.actionJustPressed() ?? false;
    }

    resetKeys(): void {
        this.controls?.resetKeys();
    }

    // --- Rendering ---

    private render(state: HudState): void {
        const g = this.barGraphics;
        g.clear();
        g.fillStyle(0x0a0d12, 0.84);
        g.fillRoundedRect(14, 14, BAR_WIDTH + 16, BAR_HEIGHT + 16, 5);
        g.fillStyle(0x300a0d, 1);
        g.fillRoundedRect(22, 22, BAR_WIDTH, BAR_HEIGHT, 4);
        const fillWidth = BAR_WIDTH * Math.max(0, Math.min(1, state.health / state.maxHealth));
        if (fillWidth > 0) {
            g.fillStyle(0xbf141f, 1);
            g.fillRoundedRect(22, 22, fillWidth, BAR_HEIGHT, 4);
        }

        this.statusText.setText(state.status);
        this.rocksText.setText(`Rocks: ${state.rocks}`);
        this.levelText.setText(`Level: ${state.level}`);

        const direction = { x: state.compassDx, y: state.compassDy };
        this.compass?.draw(direction);
        this.compassLabel.setText(portalDirectionText(direction));
    }

    private onMathOpen(payload: { question: string }): void {
        this.mathPanel?.open(payload.question);
    }

    private onMathTick(remaining: number): void {
        this.mathPanel?.setRemainingTime(remaining);
    }

    private onMathClose(): void {
        this.mathPanel?.close();
        this.resetKeys();
    }

    private layout(): void {
        const width = this.scale.width;
        this.compass?.setCenter(width - 74, 66);
        this.compassLabel.setPosition(width - 74, 116);
    }

    private addLabel(x: number, y: number, color: string): Phaser.GameObjects.Text {
        return this.add
            .text(x, y, '', { fontFamily: 'sans-serif', fontSize: '16px', color })
            .setDepth(1000);
    }
}
