import { onItemError } from '../src/errors';
import type { ActionDef, HookError } from '../src/types';

describe('errors', () => {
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

    describe('onItemError', () => {
        it('should throw a HookError with enriched properties', () => {
            const action = createAction({
                hook: 'my-hook',
                name: 'my-action',
                trace: 'my-trace',
            });
            const originalError = new Error('Original message');

            try {
                onItemError(originalError, action);
                fail('Expected onItemError to throw');
            } catch (err) {
                const hookError = err as HookError;
                expect(hookError.message).toBe('Original message');
                expect(hookError.hook).toBe('my-hook');
                expect(hookError.action).toBe('my-action');
                expect(hookError.trace).toBe('my-trace');
                expect(hookError.originalError).toBe(originalError);
            }
        });

        it('should preserve original error object', () => {
            const action = createAction();
            const originalError = new Error('Test error');
            originalError.stack = 'custom stack trace';

            try {
                onItemError(originalError, action);
            } catch (err) {
                const hookError = err as HookError;
                expect(hookError.originalError).toBe(originalError);
                expect((hookError.originalError as Error).stack).toBe('custom stack trace');
            }
        });

        it('should handle string error', () => {
            const action = createAction();
            const stringError = 'String error message';

            try {
                onItemError(stringError, action);
            } catch (err) {
                const hookError = err as HookError;
                expect(hookError.message).toBe('String error message');
                expect(hookError.originalError).toBe(stringError);
            }
        });

        it('should handle error object without message property', () => {
            const action = createAction();
            const weirdError = { code: 'ERR_001' };

            try {
                onItemError(weirdError, action);
            } catch (err) {
                const hookError = err as HookError;
                expect(hookError.message).toBe('unknown error');
                expect(hookError.originalError).toBe(weirdError);
            }
        });

        it('should handle null error', () => {
            const action = createAction();

            try {
                onItemError(null, action);
            } catch (err) {
                const hookError = err as HookError;
                expect(hookError.message).toBe('unknown error');
                expect(hookError.originalError).toBeNull();
            }
        });

        it('should handle undefined error', () => {
            const action = createAction();

            try {
                onItemError(undefined, action);
            } catch (err) {
                const hookError = err as HookError;
                expect(hookError.message).toBe('unknown error');
                expect(hookError.originalError).toBeUndefined();
            }
        });

        it('should create a proper Error instance', () => {
            const action = createAction();
            const originalError = new Error('Test');

            try {
                onItemError(originalError, action);
            } catch (err) {
                expect(err).toBeInstanceOf(Error);
            }
        });

        it('should include action hook in error', () => {
            const action = createAction({ hook: 'settings::init' });

            try {
                onItemError(new Error('fail'), action);
            } catch (err) {
                const hookError = err as HookError;
                expect(hookError.hook).toBe('settings::init');
            }
        });

        it('should include action name in error', () => {
            const action = createAction({ name: 'loadConfig' });

            try {
                onItemError(new Error('fail'), action);
            } catch (err) {
                const hookError = err as HookError;
                expect(hookError.action).toBe('loadConfig');
            }
        });

        it('should include trace in error', () => {
            const action = createAction({ trace: 'service:database' });

            try {
                onItemError(new Error('fail'), action);
            } catch (err) {
                const hookError = err as HookError;
                expect(hookError.trace).toBe('service:database');
            }
        });

        it('should handle error with only message in object', () => {
            const action = createAction();
            const errorLike = { message: 'Error-like object' };

            try {
                onItemError(errorLike, action);
            } catch (err) {
                const hookError = err as HookError;
                expect(hookError.message).toBe('Error-like object');
            }
        });

        it('should handle numeric error', () => {
            const action = createAction();

            try {
                onItemError(404, action);
            } catch (err) {
                const hookError = err as HookError;
                expect(hookError.message).toBe('unknown error');
                expect(hookError.originalError).toBe(404);
            }
        });
    });
});
