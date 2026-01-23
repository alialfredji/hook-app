import { runAction, runActionSync } from '../src/actions';
import { resetState } from '../src/state';
import type { ActionDef, HookOptions, ActionResult } from '../src/types';

describe('actions', () => {
    beforeEach(resetState);

    const createAction = (handler: ActionDef['handler'], overrides?: Partial<ActionDef>): ActionDef => ({
        enabled: true,
        hook: 'test-hook',
        name: 'test-action',
        trace: 'test',
        meta: {},
        handler,
        priority: 0,
        ...overrides,
    });

    const createOptions = (overrides?: Partial<HookOptions>): HookOptions => ({
        args: null,
        context: {},
        ...overrides,
    });

    describe('runAction (async)', () => {
        it('should execute an action and return result tuple', async () => {
            const handler = jest.fn().mockResolvedValue('result');
            const action = createAction(handler);
            const options = createOptions();

            const result = await runAction(action, options);

            expect(result[0]).toBe('result');
            expect(result[1]).toBe(action);
            expect(result[2]).toBe(options);
        });

        it('should pass args and context to handler', async () => {
            const handler = jest.fn().mockResolvedValue('done');
            const action = createAction(handler);
            const options = createOptions({
                args: { foo: 'bar' },
                context: { ctx: 'value' },
            });

            await runAction(action, options);

            expect(handler).toHaveBeenCalledWith(
                { foo: 'bar' },
                { ctx: 'value' }
            );
        });

        it('should spread object args (create a copy)', async () => {
            const originalArgs = { foo: 'bar' };
            let receivedArgs: unknown;
            const handler = jest.fn((args) => {
                receivedArgs = args;
                return 'done';
            });
            const action = createAction(handler);
            const options = createOptions({ args: originalArgs });

            await runAction(action, options);

            expect(receivedArgs).not.toBe(originalArgs);
            expect(receivedArgs).toEqual(originalArgs);
        });

        it('should pass scalar args directly (number)', async () => {
            let receivedArgs: unknown;
            const handler = jest.fn((args) => {
                receivedArgs = args;
                return 'done';
            });
            const action = createAction(handler);
            const options = createOptions({ args: 42 });

            await runAction(action, options);

            expect(receivedArgs).toBe(42);
        });

        it('should pass scalar args directly (string)', async () => {
            let receivedArgs: unknown;
            const handler = jest.fn((args) => {
                receivedArgs = args;
                return 'done';
            });
            const action = createAction(handler);
            const options = createOptions({ args: 'hello' });

            await runAction(action, options);

            expect(receivedArgs).toBe('hello');
        });

        it('should pass scalar args directly (boolean)', async () => {
            let receivedArgs: unknown;
            const handler = jest.fn((args) => {
                receivedArgs = args;
                return 'done';
            });
            const action = createAction(handler);
            const options = createOptions({ args: true });

            await runAction(action, options);

            expect(receivedArgs).toBe(true);
        });

        it('should throw error when handler throws and no onItemError', async () => {
            const error = new Error('Handler error');
            const handler = jest.fn().mockRejectedValue(error);
            const action = createAction(handler);
            const options = createOptions();

            await expect(runAction(action, options)).rejects.toThrow('Handler error');
        });

        it('should call onItemError when handler throws and return its result', async () => {
            const error = new Error('Handler error');
            const handler = jest.fn().mockRejectedValue(error);
            const action = createAction(handler);
            const onItemError = jest.fn().mockReturnValue(['fallback', action, {}] as ActionResult);
            const options = createOptions({ onItemError });

            const result = await runAction(action, options);

            expect(onItemError).toHaveBeenCalledWith(error, action, options);
            expect(result[0]).toBe('fallback');
        });
    });

    describe('runActionSync', () => {
        it('should execute an action synchronously and return result tuple', () => {
            const handler = jest.fn().mockReturnValue('sync-result');
            const action = createAction(handler);
            const options = createOptions();

            const result = runActionSync(action, options);

            expect(result[0]).toBe('sync-result');
            expect(result[1]).toBe(action);
            expect(result[2]).toBe(options);
        });

        it('should pass args and context to handler', () => {
            const handler = jest.fn().mockReturnValue('done');
            const action = createAction(handler);
            const options = createOptions({
                args: { data: 123 },
                context: { user: 'test' },
            });

            runActionSync(action, options);

            expect(handler).toHaveBeenCalledWith(
                { data: 123 },
                { user: 'test' }
            );
        });

        it('should spread object args (create a copy)', () => {
            const originalArgs = { key: 'value' };
            let receivedArgs: unknown;
            const handler = jest.fn((args) => {
                receivedArgs = args;
                return 'done';
            });
            const action = createAction(handler);
            const options = createOptions({ args: originalArgs });

            runActionSync(action, options);

            expect(receivedArgs).not.toBe(originalArgs);
            expect(receivedArgs).toEqual(originalArgs);
        });

        it('should pass scalar args directly (number)', () => {
            let receivedArgs: unknown;
            const handler = jest.fn((args) => {
                receivedArgs = args;
                return 'done';
            });
            const action = createAction(handler);
            const options = createOptions({ args: 100 });

            runActionSync(action, options);

            expect(receivedArgs).toBe(100);
        });

        it('should pass scalar args directly (string)', () => {
            let receivedArgs: unknown;
            const handler = jest.fn((args) => {
                receivedArgs = args;
                return 'done';
            });
            const action = createAction(handler);
            const options = createOptions({ args: 'test-string' });

            runActionSync(action, options);

            expect(receivedArgs).toBe('test-string');
        });

        it('should pass scalar args directly (boolean)', () => {
            let receivedArgs: unknown;
            const handler = jest.fn((args) => {
                receivedArgs = args;
                return 'done';
            });
            const action = createAction(handler);
            const options = createOptions({ args: false });

            runActionSync(action, options);

            expect(receivedArgs).toBe(false);
        });

        it('should throw error when handler throws and no onItemError', () => {
            const error = new Error('Sync handler error');
            const handler = jest.fn(() => {
                throw error;
            });
            const action = createAction(handler);
            const options = createOptions();

            expect(() => runActionSync(action, options)).toThrow('Sync handler error');
        });

        it('should call onItemError when handler throws and return its result', () => {
            const error = new Error('Sync handler error');
            const handler = jest.fn(() => {
                throw error;
            });
            const action = createAction(handler);
            const onItemError = jest.fn().mockReturnValue(['sync-fallback', action, {}] as ActionResult);
            const options = createOptions({ onItemError });

            const result = runActionSync(action, options);

            expect(onItemError).toHaveBeenCalledWith(error, action, options);
            expect(result[0]).toBe('sync-fallback');
        });
    });

    describe('return structure', () => {
        it('should return ActionResult tuple [result, action, options]', async () => {
            const handler = jest.fn().mockReturnValue({ data: 'test' });
            const action = createAction(handler);
            const options = createOptions({ args: 'input' });

            const [result, returnedAction, returnedOptions] = await runAction(action, options);

            expect(result).toEqual({ data: 'test' });
            expect(returnedAction).toBe(action);
            expect(returnedOptions).toBe(options);
        });

        it('should handle null result', async () => {
            const handler = jest.fn().mockReturnValue(null);
            const action = createAction(handler);
            const options = createOptions();

            const [result] = await runAction(action, options);

            expect(result).toBeNull();
        });

        it('should handle undefined result', async () => {
            const handler = jest.fn().mockReturnValue(undefined);
            const action = createAction(handler);
            const options = createOptions();

            const [result] = await runAction(action, options);

            expect(result).toBeUndefined();
        });
    });
});
