import { registerAction } from '../src/register-action';
import { createHook } from '../src/create-hook';
import { resetState } from '../src/state';

describe('createHook()', () => {
    beforeEach(resetState);

    test('hooks should carry on a context', () => {
        registerAction('foo', (args: unknown, ctx: unknown) => {
            expect((args as { foo: number }).foo).toBe(1);
            expect((ctx as { foo: number }).foo).toBe(2);
        });
        void createHook('foo', {
            args: { foo: 1 },
            context: { foo: 2 },
        });
    });
});
