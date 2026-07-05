import {
    CURSE_DURATION,
    CURSE_TICK_DAMAGE,
    CURSE_TICK_INTERVAL,
    INVINCIBLE_DURATION,
} from '../constants';

export type StatusEvent = 'died' | 'curse-faded' | 'invincibility-faded' | 'curse-tick';

/**
 * Player health plus the curse and invincibility timers, kept free of any
 * rendering concerns. Damage from outside sources is doubled while cursed and
 * ignored entirely while invincible.
 */
export class PlayerStatus {
    health: number;
    isDead = false;

    private curseTimer = 0;
    private curseTickTimer = 0;
    private invincibleTimer = 0;

    constructor(public maxHealth: number) {
        this.health = maxHealth;
    }

    get isCursed(): boolean {
        return this.curseTimer > 0;
    }

    get isInvincible(): boolean {
        return this.invincibleTimer > 0;
    }

    /** Applies damage; returns true if it connected (not blocked by invincibility). */
    hurt(amount: number, outsideSource: boolean): boolean {
        if (this.isDead || this.isInvincible) {
            return false;
        }

        const finalAmount = outsideSource && this.isCursed ? amount * 2 : amount;
        this.health = Math.max(0, this.health - finalAmount);
        if (this.health === 0) {
            this.isDead = true;
        }

        return true;
    }

    heal(amount: number): void {
        if (!this.isDead) {
            this.health = Math.min(this.maxHealth, this.health + amount);
        }
    }

    kill(): void {
        this.health = 0;
        this.isDead = true;
    }

    increaseMaxHealth(amount: number): void {
        this.maxHealth += amount;
        this.heal(amount);
    }

    applyCurse(): void {
        this.curseTimer = CURSE_DURATION;
        this.curseTickTimer = 0;
    }

    applyInvincibility(): void {
        this.invincibleTimer = INVINCIBLE_DURATION;
    }

    /** Advances timers; returns events that fired this tick, in order. */
    update(delta: number): StatusEvent[] {
        const events: StatusEvent[] = [];
        if (this.isDead) {
            return events;
        }

        if (this.curseTimer > 0) {
            this.curseTimer = Math.max(0, this.curseTimer - delta);
            this.curseTickTimer -= delta;
            if (this.curseTickTimer <= 0) {
                // Curse damage is self-inflicted, so it is never doubled.
                this.hurt(CURSE_TICK_DAMAGE, false);
                this.curseTickTimer = CURSE_TICK_INTERVAL;
                events.push('curse-tick');
                if (this.isDead) {
                    events.push('died');
                    return events;
                }
            }

            if (this.curseTimer <= 0) {
                events.push('curse-faded');
            }
        }

        if (this.invincibleTimer > 0) {
            this.invincibleTimer = Math.max(0, this.invincibleTimer - delta);
            if (this.invincibleTimer <= 0) {
                events.push('invincibility-faded');
            }
        }

        return events;
    }
}
