import { resetState } from '../src/state';
import { createHook } from '../src/create-hook';
import { registerAction } from '../src/register-action';

describe('hooks/serie', () => {
    beforeEach(resetState);

    it('should run serie hooks', async () => {
        const handler = jest.fn();
        registerAction({
            hook: 'foo',
            handler: () => {
                handler();
            },
        });
        await createHook('foo', { mode: 'serie' });
        expect(handler.mock.calls.length).toBe(1);
    });

    it('should run serie hooks - with helper', async () => {
        const handler = jest.fn();
        registerAction({
            hook: 'foo',
            handler: () => {
                handler();
            },
        });
        await createHook.serie('foo');
        expect(handler.mock.calls.length).toBe(1);
    });
});
