import { describe, expect, it } from 'vitest';
import { createMathChallenge } from '../src/game/core/mathChallenge';
import { createSeededRng } from '../src/game/core/rng';
import { fakeRng } from './helpers';

describe('createMathChallenge', () => {
    it('states a question whose stated answer is correct (200 seeds)', () => {
        for (let seed = 0; seed < 200; seed++) {
            const { question, answer } = createMathChallenge(createSeededRng(seed));
            const match = question.match(/^(\d+) ([+-]) (\d+) = \?$/);
            expect(match, question).not.toBeNull();

            const [, left, op, right] = match!;
            const expected = op === '+' ? Number(left) + Number(right) : Number(left) - Number(right);
            expect(answer).toBe(expected);
        }
    });

    it('never produces a negative answer', () => {
        for (let seed = 0; seed < 200; seed++) {
            expect(createMathChallenge(createSeededRng(seed)).answer).toBeGreaterThanOrEqual(0);
        }
    });

    it('swaps operands for subtraction so bigger comes first', () => {
        // intBetween(0,49) with 0.1 -> 5, with 0.9 -> 45; third value >= 0.5 -> subtraction.
        const challenge = createMathChallenge(fakeRng([0.1, 0.9, 0.9]));
        expect(challenge.question).toBe('45 - 5 = ?');
        expect(challenge.answer).toBe(40);
    });
});
