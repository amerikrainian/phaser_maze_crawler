import * as Phaser from 'phaser';
import { GameEvents } from '../events';

const PANEL_WIDTH = 320;
const PANEL_HEIGHT = 430;
const KEY_SIZE = 72;
const KEY_GAP = 12;
const MAX_ANSWER_DIGITS = 3;

/**
 * Modal math-challenge panel. Answers come from the physical keyboard
 * (digits/backspace/Enter) or the built-in touch keypad; the submitted value
 * is broadcast on the global MathAnswer event.
 */
export class MathPanel {
    private readonly container: Phaser.GameObjects.Container;
    private readonly questionText: Phaser.GameObjects.Text;
    private readonly timerText: Phaser.GameObjects.Text;
    private readonly answerText: Phaser.GameObjects.Text;
    private answer = '';
    private isOpen = false;

    constructor(private readonly scene: Phaser.Scene) {
        this.container = scene.add.container(0, 0).setDepth(1100).setVisible(false);

        const background = scene.add.graphics();
        background.fillStyle(0x0a0d12, 0.94);
        background.fillRoundedRect(-PANEL_WIDTH / 2, -PANEL_HEIGHT / 2, PANEL_WIDTH, PANEL_HEIGHT, 10);
        background.lineStyle(2, 0xb8ffe6, 1);
        background.strokeRoundedRect(-PANEL_WIDTH / 2, -PANEL_HEIGHT / 2, PANEL_WIDTH, PANEL_HEIGHT, 10);
        this.container.add(background);

        this.questionText = this.addText(0, -PANEL_HEIGHT / 2 + 36, '', '26px', '#fff2b8');
        this.timerText = this.addText(0, -PANEL_HEIGHT / 2 + 72, '', '18px', '#f2946b');
        this.answerText = this.addText(0, -PANEL_HEIGHT / 2 + 112, '_', '28px', '#ffffff');

        this.buildKeypad();

        scene.input.keyboard?.on('keydown', this.onKeyDown, this);
        scene.scale.on(Phaser.Scale.Events.RESIZE, this.layout, this);
        scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
            scene.input.keyboard?.off('keydown', this.onKeyDown, this);
            scene.scale.off(Phaser.Scale.Events.RESIZE, this.layout, this);
        });
        this.layout();
    }

    open(question: string): void {
        this.answer = '';
        this.isOpen = true;
        this.questionText.setText(question);
        this.updateAnswerText();
        this.container.setVisible(true);
    }

    close(): void {
        this.isOpen = false;
        this.container.setVisible(false);
    }

    setRemainingTime(seconds: number): void {
        this.timerText.setText(`Time: ${Math.ceil(seconds)}`);
    }

    private layout(): void {
        this.container.setPosition(this.scene.scale.width / 2, this.scene.scale.height / 2);
    }

    private buildKeypad(): void {
        const labels = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0', 'OK'];
        const gridWidth = 3 * KEY_SIZE + 2 * KEY_GAP;
        const top = -PANEL_HEIGHT / 2 + 150;

        labels.forEach((label, index) => {
            const column = index % 3;
            const row = Math.floor(index / 3);
            const x = -gridWidth / 2 + KEY_SIZE / 2 + column * (KEY_SIZE + KEY_GAP);
            const y = top + KEY_SIZE / 2 + row * (KEY_SIZE + KEY_GAP);
            this.addKey(x, y, label);
        });
    }

    private addKey(x: number, y: number, label: string): void {
        const button = this.scene.add
            .rectangle(x, y, KEY_SIZE, KEY_SIZE, 0xffffff, 0.08)
            .setStrokeStyle(1, 0xb8ffe6, 0.5)
            .setInteractive();
        const text = this.scene.add
            .text(x, y, label, { fontFamily: 'sans-serif', fontSize: '26px', color: '#ffffff' })
            .setOrigin(0.5);

        button.on(Phaser.Input.Events.GAMEOBJECT_POINTER_DOWN, () => {
            button.setFillStyle(0xffffff, 0.25);
            this.pressKey(label);
        });
        button.on(Phaser.Input.Events.GAMEOBJECT_POINTER_UP, () => button.setFillStyle(0xffffff, 0.08));
        button.on(Phaser.Input.Events.GAMEOBJECT_POINTER_OUT, () => button.setFillStyle(0xffffff, 0.08));

        this.container.add(button);
        this.container.add(text);
    }

    private pressKey(label: string): void {
        if (!this.isOpen) {
            return;
        }

        if (label === 'OK') {
            this.submit();
        } else if (label === '⌫') {
            this.answer = this.answer.slice(0, -1);
            this.updateAnswerText();
        } else if (this.answer.length < MAX_ANSWER_DIGITS) {
            this.answer += label;
            this.updateAnswerText();
        }
    }

    private onKeyDown(event: KeyboardEvent): void {
        if (!this.isOpen) {
            return;
        }

        if (event.key >= '0' && event.key <= '9') {
            this.pressKey(event.key);
        } else if (event.key === 'Backspace') {
            this.pressKey('⌫');
        } else if (event.key === 'Enter') {
            this.submit();
        }
    }

    private submit(): void {
        this.scene.game.events.emit(GameEvents.MathAnswer, parseInt(this.answer, 10));
    }

    private updateAnswerText(): void {
        this.answerText.setText(this.answer.length > 0 ? this.answer : '_');
    }

    private addText(x: number, y: number, text: string, fontSize: string, color: string): Phaser.GameObjects.Text {
        const gameText = this.scene.add
            .text(x, y, text, { fontFamily: 'sans-serif', fontSize, color })
            .setOrigin(0.5);
        this.container.add(gameText);
        return gameText;
    }
}
