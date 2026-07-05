/**
 * Read-only state hook consumed by the Playwright end-to-end tests via
 * `window.__gameDebug()`.
 */
export interface DebugState {
    scene: string;
    [key: string]: unknown;
}

declare global {
    interface Window {
        __gameDebug?: () => DebugState;
        /** Test-only teleport, exposed only on seeded (`?seed=`) runs. */
        __gameWarpTo?: (x: number, y: number) => void;
    }
}

export function setDebugState(provider: () => DebugState): void {
    window.__gameDebug = provider;
}

export function setWarpHandler(handler: ((x: number, y: number) => void) | undefined): void {
    window.__gameWarpTo = handler;
}
