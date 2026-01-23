import { createHook } from '../src/create-hook';
import { registerAction } from '../src/register-action';
import { resetState } from '../src/state';
import type { WaterfallResult } from '../src/types';

describe('hook waterfall', () => {
    beforeEach(resetState);

    test('waterfall should return its own arguments', () => {
        const res = createHook('foo', {
            mode: 'waterfall',
            args: { port: 8080 },
        }) as WaterfallResult;

        expect((res.value as { port: number }).port).toBe(8080);
    });

    test('waterfall should let extensions play with scalar arguments', () => {
        const ext = (num: number) => num + 1;
        registerAction('foo', ext);
        registerAction('foo', ext);

        const res = createHook.waterfall('foo', 1);
        expect(res.value).toBe(3);
    });

    test('waterfall should let extensions play with object arguments', () => {
        const ext = ({ num }: { num: number }) => ({ num: num + 1 });
        registerAction('foo', ext);
        registerAction('foo', ext);

        const res = createHook.waterfall('foo', { num: 1 });
        expect((res.value as { num: number }).num).toBe(3);
    });
});
