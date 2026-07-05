import * as Phaser from 'phaser';
import { Vec2 } from '../core/types';
import { TouchButton } from './TouchButton';
import { VirtualJoystick } from './VirtualJoystick';

/**
 * Merges keyboard (arrows/WASD, Space, Enter/E) and touch (virtual joystick
 * plus on-screen buttons) into one game-facing input surface.
 */
export class InputController {
    private readonly cursors: Phaser.Types.Input.Keyboard.CursorKeys;
    private readonly wasd: Record<'up' | 'down' | 'left' | 'right', Phaser.Input.Keyboard.Key>;
    private readonly jumpKey: Phaser.Input.Keyboard.Key;
    private readonly actionKeys: Phaser.Input.Keyboard.Key[];

    private joystick?: VirtualJoystick;
    private jumpButton?: TouchButton;
    private actionButton?: TouchButton;

    constructor(private readonly scene: Phaser.Scene) {
        const keyboard = scene.input.keyboard!;
        this.cursors = keyboard.createCursorKeys();
        this.wasd = {
            up: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W),
            down: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.S),
            left: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A),
            right: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D),
        };
        this.jumpKey = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
        this.actionKeys = [
            keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ENTER),
            keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.E),
        ];

        if (scene.sys.game.device.input.touch) {
            this.createTouchControls();
        }
    }

    private createTouchControls(): void {
        // Joystick + two buttons can be held at once, so track extra pointers.
        this.scene.input.addPointer(3);

        // The joystick owns the left 55% of the screen; buttons sit bottom-right.
        this.joystick = new VirtualJoystick(
            this.scene,
            (x) => x < this.scene.scale.width * 0.55,
        );
        this.jumpButton = new TouchButton(this.scene, 'JUMP');
        this.actionButton = new TouchButton(this.scene, 'ACT');

        this.layoutTouchControls();
        this.scene.scale.on(Phaser.Scale.Events.RESIZE, this.layoutTouchControls, this);
        this.scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
            this.scene.scale.off(Phaser.Scale.Events.RESIZE, this.layoutTouchControls, this);
        });
    }

    private layoutTouchControls(): void {
        const { width, height } = this.scene.scale;
        this.actionButton?.setPosition(width - 70, height - 80);
        this.jumpButton?.setPosition(width - 178, height - 130);
    }

    /** Movement direction with each axis in [-1, 1]. */
    getMoveVector(): Vec2 {
        let x = 0;
        let y = 0;

        if (this.cursors.left.isDown || this.wasd.left.isDown) x -= 1;
        if (this.cursors.right.isDown || this.wasd.right.isDown) x += 1;
        if (this.cursors.up.isDown || this.wasd.up.isDown) y -= 1;
        if (this.cursors.down.isDown || this.wasd.down.isDown) y += 1;

        if (x === 0 && y === 0 && this.joystick) {
            x = this.joystick.vector.x;
            y = this.joystick.vector.y;
        }

        return { x, y };
    }

    /** True once per jump press (Space or JUMP button). */
    jumpJustPressed(): boolean {
        const key = Phaser.Input.Keyboard.JustDown(this.jumpKey);
        const button = this.jumpButton?.consumeJustPressed() ?? false;
        return key || button;
    }

    /**
     * Clears pending key state, e.g. after a modal consumed Enter so it does
     * not double as an action press.
     */
    resetKeys(): void {
        this.jumpKey.reset();
        for (const key of this.actionKeys) {
            key.reset();
        }
    }

    /** True once per action press (Enter/E or ACT button). */
    actionJustPressed(): boolean {
        let pressed = false;
        for (const key of this.actionKeys) {
            if (Phaser.Input.Keyboard.JustDown(key)) {
                pressed = true;
            }
        }

        return (this.actionButton?.consumeJustPressed() ?? false) || pressed;
    }
}
