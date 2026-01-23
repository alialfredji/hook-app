import { resetState as resetHooksRegistriesState } from './create-hooks-registry.js';
import type { ActionDef, TraceRecord, HookState } from './types.js';

const state: HookState = {
    hooks: {},
    trace: {},
    stack: [],
};

// sort by priority DESC
export const appendAction = (hook: string, action: ActionDef): void => {
    if (!state.hooks[hook]) {
        state.hooks[hook] = [];
    }
    state.hooks[hook].push(action);
    state.hooks[hook].sort((a, b) => b.priority - a.priority);
};

export const appendTrace = (id: string, payload: TraceRecord): void => {
    if (!state.trace[id]) {
        state.trace[id] = [];
    }
    state.trace[id].push(payload);
};

export const deleteTrace = (id: string): void => {
    delete state.trace[id];
};

export const getHook = (hook: string): ActionDef[] => {
    if (!state.hooks[hook]) {
        state.hooks[hook] = [];
    }
    return state.hooks[hook];
};

export const getCurrentStack = (): string[] => [...state.stack];

export const getTraceContext = (id: string): TraceRecord[] => state.trace[id] || [];

export const getState = (): HookState => state;

// this is for unit test
export const resetState = (): void => {
    resetHooksRegistriesState();
    state.hooks = {};
    state.trace = {};
    state.stack = [];
};
