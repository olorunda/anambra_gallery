/** The page currently on screen, shared between the page lifecycle and the tour. */
export const page = { name: null, root: null, api: null };

const waiters = new Set();

export function setPage(name, root, api) {
    Object.assign(page, { name, root, api: api || null });
    waiters.forEach((fn) => fn());
}

export function waitForPage(name, timeout = 15000) {
    if (page.name === name) return Promise.resolve(page);
    return new Promise((resolve, reject) => {
        const timer = setTimeout(() => {
            waiters.delete(check);
            reject(new Error(`Timed out waiting for page "${name}"`));
        }, timeout);
        const check = () => {
            if (page.name !== name) return;
            clearTimeout(timer);
            waiters.delete(check);
            resolve(page);
        };
        waiters.add(check);
    });
}

export const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * The current visitor. Lives only until the kiosk returns to the welcome screen,
 * so one visitor's choices never carry over to the next.
 */
export const visitor = { hometown: null };

export function setHometown(id) {
    visitor.hometown = id || null;
}
