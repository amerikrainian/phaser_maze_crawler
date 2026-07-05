import { Rng } from './rng';
import { ChestContent } from './types';

/** Chest loot table; thresholds are cumulative probabilities. */
const LOOT_TABLE: readonly { threshold: number; content: ChestContent }[] = [
    { threshold: 0.26, content: ChestContent.Explosive },
    { threshold: 0.49, content: ChestContent.Apple },
    { threshold: 0.67, content: ChestContent.Teleport },
    { threshold: 0.84, content: ChestContent.Curse },
    { threshold: 0.92, content: ChestContent.Math },
    { threshold: 0.98, content: ChestContent.MaxHealthUpgrade },
];

export function rollChestContent(rng: Rng): ChestContent {
    const roll = rng.next();
    for (const entry of LOOT_TABLE) {
        if (roll < entry.threshold) {
            return entry.content;
        }
    }

    return ChestContent.Empty;
}
