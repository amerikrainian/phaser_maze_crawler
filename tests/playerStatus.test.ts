import { describe, expect, it } from 'vitest';
import {
    CURSE_DURATION,
    CURSE_TICK_DAMAGE,
    INVINCIBLE_DURATION,
} from '../src/game/constants';
import { PlayerStatus } from '../src/game/core/playerStatus';

describe('PlayerStatus', () => {
    it('applies damage and caps healing at max health', () => {
        const status = new PlayerStatus(100);
        status.hurt(30, false);
        expect(status.health).toBe(70);
        status.heal(1000);
        expect(status.health).toBe(100);
    });

    it('doubles outside damage while cursed but not inside damage', () => {
        const status = new PlayerStatus(100);
        status.applyCurse();
        status.hurt(10, true);
        expect(status.health).toBe(80);
        status.hurt(10, false);
        expect(status.health).toBe(70);
    });

    it('blocks all damage while invincible', () => {
        const status = new PlayerStatus(100);
        status.applyInvincibility();
        expect(status.hurt(50, true)).toBe(false);
        expect(status.health).toBe(100);
    });

    it('dies at zero health and stops healing', () => {
        const status = new PlayerStatus(20);
        status.hurt(20, false);
        expect(status.isDead).toBe(true);
        status.heal(10);
        expect(status.health).toBe(0);
    });

    it('ticks curse damage once per interval and reports fade', () => {
        const status = new PlayerStatus(100);
        status.applyCurse();

        let tickCount = 0;
        let faded = false;
        const step = 0.25;
        for (let elapsed = 0; elapsed < CURSE_DURATION + 1; elapsed += step) {
            for (const event of status.update(step)) {
                if (event === 'curse-tick') tickCount++;
                if (event === 'curse-faded') faded = true;
            }
        }

        // One tick immediately, then one per second for the 5s duration.
        expect(tickCount).toBeGreaterThanOrEqual(5);
        expect(faded).toBe(true);
        expect(status.isCursed).toBe(false);
        expect(status.health).toBe(100 - tickCount * CURSE_TICK_DAMAGE);
    });

    it('reports invincibility fading after its duration', () => {
        const status = new PlayerStatus(100);
        status.applyInvincibility();
        const events = status.update(INVINCIBLE_DURATION + 0.01);
        expect(events).toContain('invincibility-faded');
        expect(status.isInvincible).toBe(false);
    });

    it('raises max health and heals by the same amount', () => {
        const status = new PlayerStatus(100);
        status.hurt(50, false);
        status.increaseMaxHealth(10);
        expect(status.maxHealth).toBe(110);
        expect(status.health).toBe(60);
    });

    it('can die from curse ticks', () => {
        const status = new PlayerStatus(1);
        status.applyCurse();
        const events = status.update(0.01);
        expect(events).toContain('died');
        expect(status.isDead).toBe(true);
    });
});
