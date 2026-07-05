/** Texture keys and atlas frame indices used by the loader and sprites. */
export const TextureKeys = {
    Maze: 'maze-atlas',
    Hazards: 'hazard-atlas',
    Portal: 'portal',
    Zombie: 'zombie',
} as const;

/** maze_atlas.png is a 3x2 grid of 512px cells. */
export const MAZE_ATLAS_CELL = 512;

export enum MazeFrame {
    Player = 0,
    Floor = 1,
    Wall = 2,
    ChestClosed = 3,
    ChestOpen = 4,
    Explosion = 5,
}

/** hazard_items_atlas.png is a 1x3 strip of 724px cells. */
export const HAZARD_ATLAS_CELL = 724;

export enum HazardFrame {
    Spikes = 0,
    Rock = 1,
    Apple = 2,
}
