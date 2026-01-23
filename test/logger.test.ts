import type { ActionDef } from '../src/types';

describe('logger', () => {
    let originalLogLevel: string | undefined;
    let originalConsoleLog: typeof console.log;

    beforeEach(() => {
        originalLogLevel = process.env.LOG_LEVEL;
        originalConsoleLog = console.log;
        // Clear the module cache to reset memoized log level
        jest.resetModules();
    });

    afterEach(() => {
        if (originalLogLevel !== undefined) {
            process.env.LOG_LEVEL = originalLogLevel;
        } else {
            delete process.env.LOG_LEVEL;
        }
        console.log = originalConsoleLog;
    });

    const createAction = (overrides?: Partial<ActionDef>): ActionDef => ({
        enabled: true,
        hook: 'test-hook',
        name: 'test-action',
        trace: 'test-trace',
        meta: {},
        handler: () => {},
        priority: 0,
        ...overrides,
    });

    describe('log', () => {
        it('should log when LOG_LEVEL is debug', async () => {
            process.env.LOG_LEVEL = 'debug';
            const logs: string[] = [];
            console.log = jest.fn((text: string) => logs.push(text));

            const { log } = await import('../src/logger');
            log('test message');

            expect(logs).toContain('test message');
        });

        it('should log when LOG_LEVEL is silly', async () => {
            process.env.LOG_LEVEL = 'silly';
            const logs: string[] = [];
            console.log = jest.fn((text: string) => logs.push(text));

            const { log } = await import('../src/logger');
            log('silly message');

            expect(logs).toContain('silly message');
        });

        it('should log when LOG_LEVEL is DEBUG (case insensitive)', async () => {
            process.env.LOG_LEVEL = 'DEBUG';
            const logs: string[] = [];
            console.log = jest.fn((text: string) => logs.push(text));

            const { log } = await import('../src/logger');
            log('uppercase debug');

            expect(logs).toContain('uppercase debug');
        });

        it('should not log when LOG_LEVEL is info', async () => {
            process.env.LOG_LEVEL = 'info';
            const logs: string[] = [];
            console.log = jest.fn((text: string) => logs.push(text));

            const { log } = await import('../src/logger');
            log('should not appear');

            expect(logs).not.toContain('should not appear');
        });

        it('should not log when LOG_LEVEL is warn', async () => {
            process.env.LOG_LEVEL = 'warn';
            const logs: string[] = [];
            console.log = jest.fn((text: string) => logs.push(text));

            const { log } = await import('../src/logger');
            log('should not appear');

            expect(logs).not.toContain('should not appear');
        });

        it('should not log when LOG_LEVEL is error', async () => {
            process.env.LOG_LEVEL = 'error';
            const logs: string[] = [];
            console.log = jest.fn((text: string) => logs.push(text));

            const { log } = await import('../src/logger');
            log('should not appear');

            expect(logs).not.toContain('should not appear');
        });

        it('should not log when LOG_LEVEL is not set', async () => {
            delete process.env.LOG_LEVEL;
            const logs: string[] = [];
            console.log = jest.fn((text: string) => logs.push(text));

            const { log } = await import('../src/logger');
            log('should not appear');

            expect(logs).not.toContain('should not appear');
        });

        it('should not log when LOG_LEVEL is empty string', async () => {
            process.env.LOG_LEVEL = '';
            const logs: string[] = [];
            console.log = jest.fn((text: string) => logs.push(text));

            const { log } = await import('../src/logger');
            log('should not appear');

            expect(logs).not.toContain('should not appear');
        });
    });

    describe('logAction', () => {
        it('should format action log with name and hook', async () => {
            process.env.LOG_LEVEL = 'debug';
            const logs: string[] = [];
            console.log = jest.fn((text: string) => logs.push(text));

            const { logAction } = await import('../src/logger');
            const action = createAction({
                name: 'myAction',
                hook: 'myHook',
            });

            logAction('run', action);

            expect(logs.some((log) => log.includes('myAction@myHook'))).toBe(true);
            expect(logs.some((log) => log.includes('[hook] run'))).toBe(true);
        });

        it('should include trace origin when trace is not "unknown"', async () => {
            process.env.LOG_LEVEL = 'debug';
            const logs: string[] = [];
            console.log = jest.fn((text: string) => logs.push(text));

            const { logAction } = await import('../src/logger');
            const action = createAction({
                name: 'myAction',
                hook: 'myHook',
                trace: 'service:database',
            });

            logAction('execute', action);

            expect(logs.some((log) => log.includes('(origin: service:database)'))).toBe(true);
        });

        it('should not include trace origin when trace is "unknown"', async () => {
            process.env.LOG_LEVEL = 'debug';
            const logs: string[] = [];
            console.log = jest.fn((text: string) => logs.push(text));

            const { logAction } = await import('../src/logger');
            const action = createAction({
                name: 'myAction',
                hook: 'myHook',
                trace: 'unknown',
            });

            logAction('execute', action);

            expect(logs.some((log) => log.includes('(origin:'))).toBe(false);
        });

        it('should not include trace origin when trace is empty', async () => {
            process.env.LOG_LEVEL = 'debug';
            const logs: string[] = [];
            console.log = jest.fn((text: string) => logs.push(text));

            const { logAction } = await import('../src/logger');
            const action = createAction({
                name: 'myAction',
                hook: 'myHook',
                trace: '',
            });

            logAction('execute', action);

            expect(logs.some((log) => log.includes('(origin:'))).toBe(false);
        });

        it('should not log when LOG_LEVEL is not debug or silly', async () => {
            process.env.LOG_LEVEL = 'info';
            const logs: string[] = [];
            console.log = jest.fn((text: string) => logs.push(text));

            const { logAction } = await import('../src/logger');
            const action = createAction();

            logAction('run', action);

            expect(logs).toHaveLength(0);
        });

        it('should handle custom text prefix', async () => {
            process.env.LOG_LEVEL = 'debug';
            const logs: string[] = [];
            console.log = jest.fn((text: string) => logs.push(text));

            const { logAction } = await import('../src/logger');
            const action = createAction({ name: 'test', hook: 'hook' });

            logAction('register', action);

            expect(logs.some((log) => log.includes('[hook] register'))).toBe(true);
        });
    });
});
