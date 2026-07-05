/**
 * Cross-scene communication: the maze scene continuously writes HudState into
 * the registry (the HUD scene renders from it each frame), while the math
 * challenge flow uses global game events.
 */
export const HUD_STATE_KEY = 'hud-state';

export interface HudState {
    health: number;
    maxHealth: number;
    rocks: number;
    level: number;
    status: string;
    /** World-space offset from player to portal, drives the compass. */
    compassDx: number;
    compassDy: number;
}

export function createHudState(): HudState {
    return {
        health: 0,
        maxHealth: 1,
        rocks: 0,
        level: 1,
        status: '',
        compassDx: 1,
        compassDy: 0,
    };
}

export const GameEvents = {
    /** payload: { question: string } */
    MathOpen: 'math-open',
    /** payload: seconds remaining (number) */
    MathTick: 'math-tick',
    MathClose: 'math-close',
    /** payload: submitted answer (number, may be NaN) */
    MathAnswer: 'math-answer',
} as const;
