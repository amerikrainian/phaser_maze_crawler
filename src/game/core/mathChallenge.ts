import { Rng } from './rng';

export interface MathChallenge {
    question: string;
    answer: number;
}

/**
 * Addition or subtraction of numbers in [0, 49]; subtraction operands are
 * ordered so the answer is never negative.
 */
export function createMathChallenge(rng: Rng): MathChallenge {
    let left = rng.intBetween(0, 49);
    let right = rng.intBetween(0, 49);
    const useAddition = rng.next() < 0.5;

    if (!useAddition && right > left) {
        [left, right] = [right, left];
    }

    return {
        question: `${left} ${useAddition ? '+' : '-'} ${right} = ?`,
        answer: useAddition ? left + right : left - right,
    };
}
