import { expect, Page, test } from '@playwright/test';

/**
 * End-to-end smoke tests. The game exposes read-only state through
 * `window.__gameDebug()` and accepts a `?seed=` query parameter so runs are
 * reproducible.
 */

interface GameDebugState {
    scene: string;
    level?: number;
    health?: number;
    maxHealth?: number;
    rocks?: number;
    dead?: boolean;
    mathActive?: boolean;
    playerCell?: { x: number; y: number };
    portalCell?: { x: number; y: number };
}

declare global {
    interface Window {
        __gameDebug?: () => GameDebugState;
        __gameWarpTo?: (x: number, y: number) => void;
    }
}

async function getState(page: Page): Promise<GameDebugState> {
    return page.evaluate(() => window.__gameDebug!());
}

async function waitForScene(page: Page, scene: string): Promise<void> {
    await page.waitForFunction(
        (expected) => window.__gameDebug?.().scene === expected,
        scene,
        { timeout: 30_000 },
    );
}

async function openMenu(page: Page): Promise<void> {
    await page.goto('/?seed=1');
    await waitForScene(page, 'menu');
}

async function startMaze(page: Page, viaTap: boolean): Promise<void> {
    await openMenu(page);
    if (viaTap) {
        await page.mouse.click(200, 200);
    } else {
        await page.keyboard.press('Enter');
    }
    await waitForScene(page, 'maze');
}

test('boots to the main menu and renders a canvas', async ({ page }) => {
    await openMenu(page);
    await expect(page.locator('canvas')).toBeVisible();
});

test('starts a maze run with full health on level 1', async ({ page }) => {
    await startMaze(page, test.info().project.name === 'mobile');

    const state = await getState(page);
    expect(state.level).toBe(1);
    expect(state.health).toBe(150);
    expect(state.maxHealth).toBe(150);
    expect(state.rocks).toBe(0);
    expect(state.dead).toBe(false);
    expect(state.portalCell).toBeTruthy();
});

test('player moves through the maze with arrow keys', async ({ page }) => {
    await startMaze(page, false);
    const before = (await getState(page)).playerCell!;

    // The starting room is at least 5x5, so some direction must be open.
    let moved = false;
    for (const key of ['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp']) {
        await page.keyboard.down(key);
        await page.waitForTimeout(500);
        await page.keyboard.up(key);

        const after = (await getState(page)).playerCell!;
        if (after.x !== before.x || after.y !== before.y) {
            moved = true;
            break;
        }
    }

    expect(moved).toBe(true);
});

test('WASD also moves the player', async ({ page }) => {
    await startMaze(page, false);
    const before = (await getState(page)).playerCell!;

    let moved = false;
    for (const key of ['d', 'a', 's', 'w']) {
        await page.keyboard.down(key);
        await page.waitForTimeout(500);
        await page.keyboard.up(key);

        const after = (await getState(page)).playerCell!;
        if (after.x !== before.x || after.y !== before.y) {
            moved = true;
            break;
        }
    }

    expect(moved).toBe(true);
});

test('virtual joystick drag moves the player on touch devices', async ({ page }) => {
    test.skip(test.info().project.name !== 'mobile', 'touch controls only appear on touch devices');

    await startMaze(page, true);
    const before = (await getState(page)).playerCell!;
    const viewport = page.viewportSize()!;

    // Press in the joystick zone (left side), then drag in each direction
    // until the player leaves its starting cell.
    const baseX = viewport.width * 0.25;
    const baseY = viewport.height * 0.6;

    let moved = false;
    for (const [dx, dy] of [[80, 0], [-80, 0], [0, 80], [0, -80]]) {
        await page.mouse.move(baseX, baseY);
        await page.mouse.down();
        await page.mouse.move(baseX + dx, baseY + dy, { steps: 5 });
        await page.waitForTimeout(700);
        await page.mouse.up();

        const after = (await getState(page)).playerCell!;
        if (after.x !== before.x || after.y !== before.y) {
            moved = true;
            break;
        }
    }

    expect(moved).toBe(true);
});

test('stepping onto the portal advances to level 2', async ({ page }) => {
    await startMaze(page, test.info().project.name === 'mobile');
    const { portalCell } = await getState(page);

    // Warp onto the portal cell (test hook available on seeded runs).
    await page.evaluate((cell) => window.__gameWarpTo!(cell.x, cell.y), portalCell!);
    await page.waitForFunction(() => window.__gameDebug?.().level === 2, undefined, {
        timeout: 10_000,
    });

    const state = await getState(page);
    expect(state.scene).toBe('maze');
    expect(state.dead).toBe(false);
    expect(state.health).toBe(state.maxHealth);
});

test('seeded runs generate identical mazes', async ({ page }) => {
    await startMaze(page, test.info().project.name === 'mobile');
    const first = await getState(page);

    await startMaze(page, test.info().project.name === 'mobile');
    const second = await getState(page);

    expect(second.playerCell).toEqual(first.playerCell);
    expect(second.portalCell).toEqual(first.portalCell);
});
