import type { ActionDef } from './types.js';

interface GetLogLevelFn {
    (): string;
    cache?: string;
}

// memoize log level at request time because it might be loaded
// from a `.env.xxx` file at boot time
const getLogLevel: GetLogLevelFn = (): string => {
    if (!getLogLevel.cache) {
        getLogLevel.cache = String(process.env.LOG_LEVEL).toLowerCase();
    }
    return getLogLevel.cache;
};

export const log = (text: string): void => {
    if ([ 'debug', 'silly' ].includes(getLogLevel())) {
        console.log(text);
    }
};

export const logAction = (text: string, action: ActionDef): void => {
    const name = `${action.name}@${action.hook}`;
    const trace =
        action.trace && action.trace !== 'unknown'
            ? `(origin: ${action.trace})`
            : '';
    log(`[hook] ${text} - "${name}" ${trace}`);
};
