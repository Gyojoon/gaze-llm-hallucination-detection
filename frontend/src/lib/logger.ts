/**
 * Simple logger utility
 */
export const debug = (...args: unknown[]) => {
    // Only log in dev mode or if explicitly enabled
    if (import.meta.env.DEV || import.meta.env.VITE_DEBUG_LOGS === 'true') {
        console.log('[DEBUG]', ...args);
    }
};
