import { TILE_SIZE } from '../constants';
import { Vec2 } from './types';

/**
 * Text description of where the portal lies relative to the player, e.g.
 * "north east" or "here" when within the dead zone.
 */
export function portalDirectionText(delta: Vec2): string {
    const deadZone = TILE_SIZE * 0.45;
    const vertical = delta.y < -deadZone ? 'north' : delta.y > deadZone ? 'south' : '';
    const horizontal = delta.x < -deadZone ? 'west' : delta.x > deadZone ? 'east' : '';

    if (vertical && horizontal) {
        return `${vertical} ${horizontal}`;
    }

    return vertical || horizontal || 'here';
}
