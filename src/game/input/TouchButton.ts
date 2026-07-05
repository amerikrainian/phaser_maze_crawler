import * as Phaser from 'phaser';

const BUTTON_RADIUS = 44;

/** Round on-screen button that tracks held and just-pressed states. */
export class TouchButton {
    isDown = false;

    private justPressed = false;
    private readonly circle: Phaser.GameObjects.Arc;
    private readonly label: Phaser.GameObjects.Text;

    constructor(scene: Phaser.Scene, label: string) {
        this.circle = scene.add
            .circle(0, 0, BUTTON_RADIUS, 0xffffff, 0.1)
            .setStrokeStyle(2, 0xffffff, 0.4)
            .setScrollFactor(0)
            .setDepth(1000)
            .setInteractive(
                new Phaser.Geom.Circle(BUTTON_RADIUS, BUTTON_RADIUS, BUTTON_RADIUS),
                Phaser.Geom.Circle.Contains,
            );
        this.label = scene.add
            .text(0, 0, label, { fontFamily: 'sans-serif', fontSize: '18px', color: '#ffffff' })
            .setOrigin(0.5)
            .setAlpha(0.85)
            .setScrollFactor(0)
            .setDepth(1001);

        this.circle.on(Phaser.Input.Events.GAMEOBJECT_POINTER_DOWN, () => {
            this.isDown = true;
            this.justPressed = true;
            this.circle.setFillStyle(0xffffff, 0.3);
        });
        const release = () => {
            this.isDown = false;
            this.circle.setFillStyle(0xffffff, 0.1);
        };
        this.circle.on(Phaser.Input.Events.GAMEOBJECT_POINTER_UP, release);
        this.circle.on(Phaser.Input.Events.GAMEOBJECT_POINTER_OUT, release);
    }

    setPosition(x: number, y: number): void {
        this.circle.setPosition(x, y);
        this.label.setPosition(x, y);
    }

    /** Returns true once per press. */
    consumeJustPressed(): boolean {
        const pressed = this.justPressed;
        this.justPressed = false;
        return pressed;
    }
}
