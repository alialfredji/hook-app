import {
    appendTrace,
    getCurrentStack,
    getTraceContext,
    getState,
} from './state.js';
import { SYMBOLS, SEPARATOR } from './constants.js';
import type {
    ActionDef,
    HookOptions,
    TraceRecord,
    CompactTraceRecord,
    TraceDensity,
    TraceOutput,
    TraceContext,
    TraceHookFn,
    LogTraceFn,
    LogBootFn,
} from './types.js';

export const traceAction = (action: ActionDef, options: HookOptions = {}): void => {
    const { trace } = options;

    if (!trace) return;

    appendTrace(trace, {
        hook: action.hook,
        name: action.name,
        trace: action.trace,
        meta: action.meta,
        priority: action.priority,
        stack: getCurrentStack(),
    });
};

// should use the "stack" info to nest items into each other
export const nestObjects = <T>(list: T[]): T[] => {
    return list;
};

export const traceHook: TraceHookFn = (ctx: TraceContext = 'boot') =>
    (density: TraceDensity = 'normal') => {
        const trace = getTraceContext(ctx);
        const records = trace.map((record): TraceRecord | CompactTraceRecord => {
            switch (density) {
                case 'full':
                    return record;
                case 'normal':
                    return {
                        hook: record.hook,
                        name: record.name,
                        priority: record.priority,
                        trace: record.trace,
                        meta: record.meta,
                        stack: record.stack,
                    };
                case 'compact': {
                    const depth = '  '.repeat(record.stack.length - 1);
                    const firstChar = record.hook[0] ?? '';
                    const sep = (SYMBOLS as readonly string[]).includes(firstChar) ? ' ' : SEPARATOR;
                    return {
                        hook: `${depth}${record.name}${sep}${record.hook}`,
                        stack: record.stack,
                    };
                }
                default:
                    throw new Error(`[hook] unknown trace density "${density as string}"`);
            }
        });

        return (output: TraceOutput = 'json') => {
            switch (output) {
                case 'json':
                    return nestObjects(records);
                case 'cli':
                    return records.map((record) => record.hook);
                default:
                    throw new Error(`[hook] unknown trace output "${output as string}"`);
            }
        };
    };

export const logTrace: LogTraceFn = (log) => (ctx) => (options = {}) => {
    const ctxTrace = (traceHook(ctx)('compact')('cli') as string[]).join('\n');
    const title = `  @hooks - ${options.title || 'stack trace'}  `;
    log('');
    log('');
    log('-'.repeat(title.length));
    log(title);
    log('-'.repeat(title.length));
    log('');
    if (options.showBoot) {
        const bootTrace = (traceHook('boot')('compact')('cli') as string[]).join('\n');
        log(bootTrace);
    }
    log(ctxTrace);
    log('');
    log('');
};

export const logBoot: LogBootFn = (log = console.log) => { logTrace(log)('boot')({ title: 'boot' }); };

traceHook.getHooks = (hookName: string) => getState().hooks[hookName];
