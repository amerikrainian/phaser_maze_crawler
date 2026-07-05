import {
    MAX_ROCK_CLUSTER_SIZE,
    MIN_ROCK_CLUSTER_SIZE,
    ROCK_FALL_INTERVAL,
} from '../constants';

function clamp(value: number, min: number, max: number): number {
    return Math.min(max, Math.max(min, value));
}

export function getSpikeCount(roomCount: number, level: number): number {
    return clamp(roomCount + (level - 1) * 3, 8, 28);
}

export function getChestCount(roomCount: number): number {
    return clamp(roomCount * 2, 8, 16);
}

export function getZombieCount(level: number): number {
    return clamp(3 + level, 4, 14);
}

export function getRockFallInterval(level: number): number {
    return Math.max(1.15, ROCK_FALL_INTERVAL - (level - 1) * 0.22);
}

export function getRockClusterMin(level: number): number {
    return Math.min(MIN_ROCK_CLUSTER_SIZE + Math.floor((level - 1) / 2), 6);
}

export function getRockClusterMax(level: number): number {
    return Math.min(MAX_ROCK_CLUSTER_SIZE + (level - 1), 10);
}
