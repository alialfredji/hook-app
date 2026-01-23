import { traceAction, traceHook, logTrace, logBoot } from '../src/tracer';
import { resetState, appendTrace, getTraceContext } from '../src/state';
import type { ActionDef, HookOptions, TraceRecord, CompactTraceRecord } from '../src/types';

describe('tracer', () => {
    beforeEach(resetState);

    const createAction = (overrides?: Partial<ActionDef>): ActionDef => ({
        enabled: true,
        hook: 'test-hook',
        name: 'test-action',
        trace: 'test-trace',
        meta: { key: 'value' },
        handler: () => {},
        priority: 10,
        ...overrides,
    });

    const createOptions = (overrides?: Partial<HookOptions>): HookOptions => ({
        args: null,
        context: {},
        ...overrides,
    });

    describe('traceAction', () => {
        it('should not trace when trace option is not provided', () => {
            const action = createAction();
            const options = createOptions();

            traceAction(action, options);

            expect(getTraceContext('boot')).toEqual([]);
        });

        it('should append trace record when trace option is provided', () => {
            const action = createAction({
                hook: 'my-hook',
                name: 'my-action',
                trace: 'my-trace',
                meta: { foo: 'bar' },
                priority: 5,
            });
            const options = createOptions({ trace: 'test-ctx' });

            traceAction(action, options);

            const records = getTraceContext('test-ctx');
            expect(records).toHaveLength(1);
            expect(records[0]?.hook).toBe('my-hook');
            expect(records[0]?.name).toBe('my-action');
            expect(records[0]?.trace).toBe('my-trace');
            expect(records[0]?.meta).toEqual({ foo: 'bar' });
            expect(records[0]?.priority).toBe(5);
        });

        it('should use empty options when not provided', () => {
            const action = createAction();

            // Should not throw
            traceAction(action);
            expect(getTraceContext('boot')).toEqual([]);
        });

        it('should include stack in trace record', () => {
            const action = createAction();
            const options = createOptions({ trace: 'ctx' });

            traceAction(action, options);

            const records = getTraceContext('ctx');
            expect(records[0]).toHaveProperty('stack');
            expect(Array.isArray(records[0]?.stack)).toBe(true);
        });
    });

    describe('traceHook', () => {
        beforeEach(() => {
            // Add some trace records for testing
            appendTrace('test-ctx', {
                hook: 'hook1',
                name: 'action1',
                trace: 'trace1',
                meta: { id: 1 },
                priority: 10,
                stack: ['hook1'],
            });
            appendTrace('test-ctx', {
                hook: 'hook2',
                name: 'action2',
                trace: 'trace2',
                meta: { id: 2 },
                priority: 5,
                stack: ['hook1', 'hook2'],
            });
        });

        describe('density: full', () => {
            it('should return full trace records', () => {
                const records = traceHook('test-ctx')('full')('json') as TraceRecord[];

                expect(records).toHaveLength(2);
                expect(records[0]).toEqual({
                    hook: 'hook1',
                    name: 'action1',
                    trace: 'trace1',
                    meta: { id: 1 },
                    priority: 10,
                    stack: ['hook1'],
                });
            });
        });

        describe('density: normal', () => {
            it('should return normal density records', () => {
                const records = traceHook('test-ctx')('normal')('json') as TraceRecord[];

                expect(records).toHaveLength(2);
                expect(records[0]).toHaveProperty('hook');
                expect(records[0]).toHaveProperty('name');
                expect(records[0]).toHaveProperty('priority');
                expect(records[0]).toHaveProperty('trace');
                expect(records[0]).toHaveProperty('meta');
                expect(records[0]).toHaveProperty('stack');
            });
        });

        describe('density: compact', () => {
            it('should return compact trace records', () => {
                const records = traceHook('test-ctx')('compact')('json') as CompactTraceRecord[];

                expect(records).toHaveLength(2);
                expect(records[0]).toHaveProperty('hook');
                expect(records[0]).toHaveProperty('stack');
            });

            it('should format hook with indentation based on stack depth', () => {
                const records = traceHook('test-ctx')('compact')('json') as CompactTraceRecord[];

                // First record has stack depth 1, no indentation
                expect(records[0]?.hook).toMatch(/^action1/);

                // Second record has stack depth 2, 2 spaces indentation
                expect(records[1]?.hook).toMatch(/^ {2}action2/);
            });
        });

        describe('output: json', () => {
            it('should return array of records', () => {
                const records = traceHook('test-ctx')('normal')('json');

                expect(Array.isArray(records)).toBe(true);
                expect(records).toHaveLength(2);
            });
        });

        describe('output: cli', () => {
            it('should return array of formatted strings', () => {
                const output = traceHook('test-ctx')('compact')('cli') as string[];

                expect(Array.isArray(output)).toBe(true);
                expect(typeof output[0]).toBe('string');
            });
        });

        describe('default values', () => {
            it('should use boot context by default', () => {
                appendTrace('boot', {
                    hook: 'boot-hook',
                    name: 'boot-action',
                    trace: 'boot',
                    meta: {},
                    priority: 0,
                    stack: [],
                });

                const records = traceHook()('normal')('json') as TraceRecord[];

                expect(records).toHaveLength(1);
                expect(records[0]?.hook).toBe('boot-hook');
            });

            it('should use normal density by default', () => {
                const getRecords = traceHook('test-ctx');
                const records = getRecords()('json') as TraceRecord[];

                expect(records).toHaveLength(2);
                expect(records[0]).toHaveProperty('hook');
            });

            it('should use json output by default', () => {
                const records = traceHook('test-ctx')('normal')();

                expect(Array.isArray(records)).toBe(true);
            });
        });

        describe('error handling', () => {
            it('should throw for unknown density', () => {
                expect(() => {
                    traceHook('test-ctx')('invalid' as 'full')('json');
                }).toThrow('[hook] unknown trace density "invalid"');
            });

            it('should throw for unknown output format', () => {
                expect(() => {
                    traceHook('test-ctx')('normal')('invalid' as 'json');
                }).toThrow('[hook] unknown trace output "invalid"');
            });
        });

        describe('empty context', () => {
            it('should return empty array for non-existent context', () => {
                const records = traceHook('non-existent')('normal')('json');

                expect(records).toEqual([]);
            });
        });
    });

    describe('traceHook.getHooks', () => {
        it('should return hooks from state', () => {
            // This function returns state.hooks[hookName], which is tested indirectly
            const hooks = traceHook.getHooks('test-hook');
            expect(hooks).toBeUndefined();
        });
    });

    describe('logTrace', () => {
        it('should format and log trace output', () => {
            appendTrace('test-ctx', {
                hook: 'hook1',
                name: 'action1',
                trace: 'trace1',
                meta: {},
                priority: 0,
                stack: ['hook1'],
            });

            const logs: string[] = [];
            const mockLog = (text: string) => logs.push(text);

            logTrace(mockLog)('test-ctx')({ title: 'Test Title' });

            expect(logs.some((log) => log.includes('Test Title'))).toBe(true);
            expect(logs.some((log) => log.includes('action1'))).toBe(true);
        });

        it('should use default title when not provided', () => {
            const logs: string[] = [];
            const mockLog = (text: string) => logs.push(text);

            logTrace(mockLog)('test-ctx')({});

            expect(logs.some((log) => log.includes('stack trace'))).toBe(true);
        });

        it('should include boot trace when showBoot is true', () => {
            appendTrace('boot', {
                hook: 'boot-hook',
                name: 'boot-action',
                trace: 'boot',
                meta: {},
                priority: 0,
                stack: ['boot'],
            });
            appendTrace('test-ctx', {
                hook: 'ctx-hook',
                name: 'ctx-action',
                trace: 'test',
                meta: {},
                priority: 0,
                stack: ['ctx'],
            });

            const logs: string[] = [];
            const mockLog = (text: string) => logs.push(text);

            logTrace(mockLog)('test-ctx')({ showBoot: true });

            expect(logs.some((log) => log.includes('boot-action'))).toBe(true);
            expect(logs.some((log) => log.includes('ctx-action'))).toBe(true);
        });

        it('should not include boot trace when showBoot is false', () => {
            appendTrace('boot', {
                hook: 'boot-hook',
                name: 'boot-action',
                trace: 'boot',
                meta: {},
                priority: 0,
                stack: ['boot'],
            });
            appendTrace('test-ctx', {
                hook: 'ctx-hook',
                name: 'ctx-action',
                trace: 'test',
                meta: {},
                priority: 0,
                stack: ['ctx'],
            });

            const logs: string[] = [];
            const mockLog = (text: string) => logs.push(text);

            logTrace(mockLog)('test-ctx')({ showBoot: false });

            expect(logs.some((log) => log.includes('boot-action'))).toBe(false);
            expect(logs.some((log) => log.includes('ctx-action'))).toBe(true);
        });

        it('should format with proper header lines', () => {
            const logs: string[] = [];
            const mockLog = (text: string) => logs.push(text);

            logTrace(mockLog)('test-ctx')({ title: 'My Title' });

            // Should have empty lines and dash separators
            expect(logs.filter((log) => log === '').length).toBeGreaterThan(0);
            expect(logs.some((log) => log.startsWith('-'))).toBe(true);
        });
    });

    describe('logBoot', () => {
        it('should log boot trace with default console.log', () => {
            const originalLog = console.log;
            const logs: string[] = [];
            console.log = (text: string) => logs.push(text);

            try {
                appendTrace('boot', {
                    hook: 'boot-hook',
                    name: 'boot-action',
                    trace: 'boot',
                    meta: {},
                    priority: 0,
                    stack: ['boot'],
                });

                logBoot();

                expect(logs.some((log) => log.includes('boot'))).toBe(true);
            } finally {
                console.log = originalLog;
            }
        });

        it('should use provided log function', () => {
            appendTrace('boot', {
                hook: 'boot-hook',
                name: 'boot-action',
                trace: 'boot',
                meta: {},
                priority: 0,
                stack: ['boot'],
            });

            const logs: string[] = [];
            const mockLog = (text: string) => logs.push(text);

            logBoot(mockLog);

            expect(logs.some((log) => log.includes('boot'))).toBe(true);
        });
    });
});
