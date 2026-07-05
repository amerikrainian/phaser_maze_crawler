/** Sound keys and file locations used by the loader and the maze scene. */
export const SoundKeys = {
    Apple: 'sfx-apple',
    ChestExplode: 'sfx-chest-explode',
    Cursed: 'sfx-cursed',
    DeathGeneric: 'sfx-death-generic',
    DeathRock: 'sfx-death-rock',
    DeathZombie: 'sfx-death-zombie',
    LevelClear: 'sfx-level-clear',
    MathCorrect: 'sfx-math-correct',
    RockPickedUp: 'sfx-rock-picked-up',
    Teleport: 'sfx-teleport',
    WallBroken: 'sfx-wall-broken',
    Ambience1: 'ambience-1',
} as const;

export type SoundKey = (typeof SoundKeys)[keyof typeof SoundKeys];

/**
 * Path per sound without extension: each exists as both .ogg and .m4a so the
 * loader can offer both and the browser picks a codec it supports.
 */
export const SOUND_FILES: Readonly<Record<SoundKey, string>> = {
    [SoundKeys.Apple]: 'assets/audio/apple',
    [SoundKeys.ChestExplode]: 'assets/audio/chest_explode',
    [SoundKeys.Cursed]: 'assets/audio/cursed',
    [SoundKeys.DeathGeneric]: 'assets/audio/death/generic',
    [SoundKeys.DeathRock]: 'assets/audio/death/rock',
    [SoundKeys.DeathZombie]: 'assets/audio/death/zombie',
    [SoundKeys.LevelClear]: 'assets/audio/level_clear',
    [SoundKeys.MathCorrect]: 'assets/audio/math_challenge_correct',
    [SoundKeys.RockPickedUp]: 'assets/audio/rock_picked_up',
    [SoundKeys.Teleport]: 'assets/audio/teleport',
    [SoundKeys.WallBroken]: 'assets/audio/wall_broken',
    [SoundKeys.Ambience1]: 'assets/audio/ambience/1',
};

/** Looping background tracks; one is picked at random per run and carries across levels. */
export const AMBIENCE_KEYS: readonly SoundKey[] = [SoundKeys.Ambience1];

export const AMBIENCE_VOLUME = 0.35;

/** What killed the player; causes without a dedicated sound use 'generic'. */
export type DeathCause = 'generic' | 'rock' | 'zombie';

export const DEATH_SOUNDS: Readonly<Record<DeathCause, SoundKey>> = {
    generic: SoundKeys.DeathGeneric,
    rock: SoundKeys.DeathRock,
    zombie: SoundKeys.DeathZombie,
};
