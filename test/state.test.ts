import { resetState, appendAction, getHook } from '../src/state';
import type { ActionDef } from '../src/types';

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
});
