import { describe, expect, it } from 'vitest';
import { portalDirectionText } from '../src/game/core/compass';

describe('portalDirectionText', () => {
    it.each([
        [{ x: 0, y: -100 }, 'north'],
        [{ x: 0, y: 100 }, 'south'],
        [{ x: -100, y: 0 }, 'west'],
        [{ x: 100, y: 0 }, 'east'],
        [{ x: 100, y: -100 }, 'north east'],
        [{ x: -100, y: 100 }, 'south west'],
        [{ x: 0, y: 0 }, 'here'],
        [{ x: 10, y: 10 }, 'here'], // inside dead zone
    ])('describes %o as %s', (delta, expected) => {
        expect(portalDirectionText(delta)).toBe(expected);
    });
});
