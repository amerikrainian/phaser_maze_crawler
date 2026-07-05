import { Rng } from '../src/game/core/rng';

/**
 * Rng that replays a fixed sequence of [0, 1) values (repeating the last one),
 * so tests can steer random decisions precisely.
 */
export function fakeRng(values: number[]): Rng {
    let index = 0;
    const next = () => {
        const value = values[Math.min(index, values.length - 1)];
        index++;
        return value;
    };

    return {
        next,
        intBetween: (min, max) => min + Math.floor(next() * (max - min + 1)),
        floatBetween: (min, max) => min + next() * (max - min),
    };
}
