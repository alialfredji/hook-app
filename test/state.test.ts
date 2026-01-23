import {
    resetState,
    appendAction,
    getHook,
    appendTrace,
    deleteTrace,
    getCurrentStack,
    getTraceContext,
    getState,
} from '../src/state';
import type { ActionDef, TraceRecord } from '../src/types';

describe('state/appendAction', () => {
    beforeEach(resetState);

    it('should append a single action', () => {
        const action = {
            action: 'xxx',
            handler: () => {},
        } as unknown as ActionDef;
        appendAction('foo', action);
        expect(getHook('foo')[0]).toBe(action);
    });

    it('should sort actions by priority', () => {
        const action1 = {
            action: 'x1',
            handler: () => {},
            priority: 1,
        } as unknown as ActionDef;
        const action2 = {
            action: 'x2',
            handler: () => {},
            priority: 2,
        } as unknown as ActionDef;
        appendAction('foo', action1);
        appendAction('foo', action2);
        expect(getHook('foo')[0]).toBe(action2);
    });

    it('should create hook array if it does not exist', () => {
        const action = { priority: 0 } as unknown as ActionDef;
        appendAction('new-hook', action);
        expect(getHook('new-hook')).toContain(action);
    });
});

describe('state/getHook', () => {
    beforeEach(resetState);

    it('should return empty array for non-existent hook', () => {
        expect(getHook('non-existent')).toEqual([]);
    });

    it('should create empty array for non-existent hook', () => {
        const hook1 = getHook('new-hook');
        const hook2 = getHook('new-hook');
        expect(hook1).toBe(hook2); // Same reference
    });
});

describe('state/appendTrace', () => {
    beforeEach(resetState);

    it('should append a trace record to a context', () => {
        const record: TraceRecord = {
            hook: 'test-hook',
            name: 'test-action',
            trace: 'test-trace',
            meta: {},
            priority: 0,
            stack: ['test-hook'],
        };

        appendTrace('my-context', record);

        expect(getTraceContext('my-context')).toHaveLength(1);
        expect(getTraceContext('my-context')[0]).toBe(record);
    });

    it('should append multiple trace records to same context', () => {
        const record1: TraceRecord = {
            hook: 'hook1',
            name: 'action1',
            trace: 'trace1',
            meta: {},
            priority: 0,
            stack: [],
        };
        const record2: TraceRecord = {
            hook: 'hook2',
            name: 'action2',
            trace: 'trace2',
            meta: {},
            priority: 0,
            stack: [],
        };

        appendTrace('ctx', record1);
        appendTrace('ctx', record2);

        expect(getTraceContext('ctx')).toHaveLength(2);
        expect(getTraceContext('ctx')[0]).toBe(record1);
        expect(getTraceContext('ctx')[1]).toBe(record2);
    });

    it('should create trace context if it does not exist', () => {
        const record: TraceRecord = {
            hook: 'hook',
            name: 'name',
            trace: 'trace',
            meta: {},
            priority: 0,
            stack: [],
        };

        appendTrace('new-context', record);

        expect(getTraceContext('new-context')).toContain(record);
    });
});

describe('state/deleteTrace', () => {
    beforeEach(resetState);

    it('should delete trace context', () => {
        const record: TraceRecord = {
            hook: 'hook',
            name: 'name',
            trace: 'trace',
            meta: {},
            priority: 0,
            stack: [],
        };

        appendTrace('to-delete', record);
        expect(getTraceContext('to-delete')).toHaveLength(1);

        deleteTrace('to-delete');
        expect(getTraceContext('to-delete')).toEqual([]);
    });

    it('should not throw when deleting non-existent trace', () => {
        expect(() => deleteTrace('non-existent')).not.toThrow();
    });
});

describe('state/getCurrentStack', () => {
    beforeEach(resetState);

    it('should return empty array initially', () => {
        expect(getCurrentStack()).toEqual([]);
    });

    it('should return a copy of the stack', () => {
        const state = getState();
        state.stack.push('hook1');
        state.stack.push('hook2');

        const stack = getCurrentStack();
        expect(stack).toEqual(['hook1', 'hook2']);

        // Verify it's a copy
        stack.push('hook3');
        expect(getCurrentStack()).toEqual(['hook1', 'hook2']);
    });
});

describe('state/getTraceContext', () => {
    beforeEach(resetState);

    it('should return empty array for non-existent context', () => {
        expect(getTraceContext('non-existent')).toEqual([]);
    });

    it('should return trace records for existing context', () => {
        const record: TraceRecord = {
            hook: 'hook',
            name: 'name',
            trace: 'trace',
            meta: {},
            priority: 0,
            stack: [],
        };

        appendTrace('existing', record);
        expect(getTraceContext('existing')).toContain(record);
    });
});

describe('state/getState', () => {
    beforeEach(resetState);

    it('should return the full state object', () => {
        const state = getState();

        expect(state).toHaveProperty('hooks');
        expect(state).toHaveProperty('trace');
        expect(state).toHaveProperty('stack');
    });

    it('should reflect mutations to hooks', () => {
        const action = { priority: 0 } as unknown as ActionDef;
        appendAction('test-hook', action);

        const state = getState();
        expect(state.hooks['test-hook']).toContain(action);
    });

    it('should reflect mutations to trace', () => {
        const record: TraceRecord = {
            hook: 'hook',
            name: 'name',
            trace: 'trace',
            meta: {},
            priority: 0,
            stack: [],
        };
        appendTrace('test-ctx', record);

        const state = getState();
        expect(state.trace['test-ctx']).toContain(record);
    });
});

describe('state/resetState', () => {
    it('should clear all hooks', () => {
        const action = { priority: 0 } as unknown as ActionDef;
        appendAction('test-hook', action);

        resetState();

        expect(getHook('test-hook')).toEqual([]);
    });

    it('should clear all traces', () => {
        const record: TraceRecord = {
            hook: 'hook',
            name: 'name',
            trace: 'trace',
            meta: {},
            priority: 0,
            stack: [],
        };
        appendTrace('test-ctx', record);

        resetState();

        expect(getTraceContext('test-ctx')).toEqual([]);
    });

    it('should clear the stack', () => {
        const state = getState();
        state.stack.push('hook1');

        resetState();

        expect(getCurrentStack()).toEqual([]);
    });
});
