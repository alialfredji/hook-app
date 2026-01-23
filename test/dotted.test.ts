import dotted from '../src/dotted';

describe('dotted', () => {
    describe('get values', () => {
        it('should return the source when no path is provided', () => {
            const source = { foo: 'bar' };
            expect(dotted(source)).toBe(source);
        });

        it('should return the source when path is empty string', () => {
            const source = { foo: 'bar' };
            expect(dotted(source, '')).toBe(source);
        });

        it('should access a single level property', () => {
            const source = { foo: 'bar' };
            expect(dotted(source, 'foo')).toBe('bar');
        });

        it('should access nested properties', () => {
            const source = { a: { b: { c: 'deep' } } };
            expect(dotted(source, 'a.b.c')).toBe('deep');
        });

        it('should return undefined for non-existent paths', () => {
            const source = { foo: 'bar' };
            expect(dotted(source, 'baz')).toBeUndefined();
        });

        it('should throw for deeply non-existent paths when intermediate is undefined', () => {
            const source = { foo: 'bar' };
            // When accessing a property on undefined, it throws
            expect(() => dotted(source, 'foo.baz.qux')).toThrow();
        });
    });

    describe('special path: $JSON', () => {
        it('should stringify a value', () => {
            const source = { foo: { bar: 'baz' } };
            expect(dotted(source, 'foo.$JSON')).toBe('{"bar":"baz"}');
        });

        it('should stringify an array', () => {
            const source = { items: [1, 2, 3] };
            expect(dotted(source, 'items.$JSON')).toBe('[1,2,3]');
        });

        it('should stringify the root object', () => {
            const source = { a: 1 };
            expect(dotted(source, '$JSON')).toBe('{"a":1}');
        });
    });

    describe('special path: $LENGTH', () => {
        it('should return array length', () => {
            const source = { items: [1, 2, 3, 4, 5] };
            expect(dotted(source, 'items.$LENGTH')).toBe(5);
        });

        it('should return 0 for empty array', () => {
            const source = { items: [] };
            expect(dotted(source, 'items.$LENGTH')).toBe(0);
        });
    });

    describe('special path: $FIRST', () => {
        it('should return first element of array', () => {
            const source = { items: ['a', 'b', 'c'] };
            expect(dotted(source, 'items.$FIRST')).toBe('a');
        });

        it('should return undefined for empty array', () => {
            const source = { items: [] };
            expect(dotted(source, 'items.$FIRST')).toBeUndefined();
        });

        it('should return first element of nested array', () => {
            const source = { data: { items: [{ id: 1 }, { id: 2 }] } };
            expect(dotted(source, 'data.items.$FIRST')).toEqual({ id: 1 });
        });
    });

    describe('special path: $LAST', () => {
        it('should return last element of array', () => {
            const source = { items: ['a', 'b', 'c'] };
            expect(dotted(source, 'items.$LAST')).toBe('c');
        });

        it('should return undefined for empty array', () => {
            const source = { items: [] };
            expect(dotted(source, 'items.$LAST')).toBeUndefined();
        });

        it('should return last element of nested array', () => {
            const source = { data: { items: [{ id: 1 }, { id: 2 }] } };
            expect(dotted(source, 'data.items.$LAST')).toEqual({ id: 2 });
        });
    });

    describe('special path: $N (index access)', () => {
        it('should access array by index $0', () => {
            const source = { items: ['a', 'b', 'c'] };
            expect(dotted(source, 'items.$0')).toBe('a');
        });

        it('should access array by index $1', () => {
            const source = { items: ['a', 'b', 'c'] };
            expect(dotted(source, 'items.$1')).toBe('b');
        });

        it('should access array by index $2', () => {
            const source = { items: ['a', 'b', 'c'] };
            expect(dotted(source, 'items.$2')).toBe('c');
        });

        it('should return undefined for out of bounds index', () => {
            const source = { items: ['a', 'b'] };
            expect(dotted(source, 'items.$10')).toBeUndefined();
        });

        it('should chain index access with property access', () => {
            const source = { users: [{ name: 'Alice' }, { name: 'Bob' }] };
            expect(dotted(source, 'users.$1.name')).toBe('Bob');
        });
    });

    describe('set values', () => {
        it('should set a single level property', () => {
            const source = { foo: 'bar' };
            dotted.set(source, 'foo', 'baz');
            expect(source.foo).toBe('baz');
        });

        it('should set nested properties', () => {
            const source = { a: { b: { c: 'old' } } };
            dotted.set(source, 'a.b.c', 'new');
            expect(source.a.b.c).toBe('new');
        });

        it('should create intermediate objects when setting deep paths', () => {
            const source = {} as Record<string, unknown>;
            dotted.set(source, 'a.b.c', 'value');
            expect((source as { a: { b: { c: string } } }).a.b.c).toBe('value');
        });

        it('should return source if path is empty', () => {
            const source = { foo: 'bar' };
            const result = dotted.set(source, '', 'baz');
            expect(result).toBe(source);
        });

        it('should return source unchanged when path token is empty after pop', () => {
            const source = { foo: 'bar' };
            const result = dotted.set(source, '', 'newValue');
            expect(result.foo).toBe('bar');
        });

        it('should create source object when source is null/undefined', () => {
            const result = dotted.set(null as unknown as Record<string, unknown>, 'foo.bar', 'value');
            expect((result as { foo: { bar: string } }).foo.bar).toBe('value');
        });

        it('should handle scalar source by returning value directly', () => {
            const result = dotted.set('string' as unknown as string, 'any.path', 'newValue');
            expect(result).toBe('newValue');
        });

        it('should handle number source by returning value directly', () => {
            const result = dotted.set(42 as unknown as number, 'any.path', 'newValue');
            expect(result).toBe('newValue');
        });

        it('should handle boolean source by returning value directly', () => {
            const result = dotted.set(true as unknown as boolean, 'any.path', 'newValue');
            expect(result).toBe('newValue');
        });
    });

    describe('edge cases', () => {
        it('should handle accessing properties on arrays', () => {
            const source = { items: [1, 2, 3] };
            expect(dotted(source, 'items.length')).toBe(3);
        });

        it('should return undefined for unknown $ special paths on non-arrays', () => {
            const source = { foo: 'bar' };
            expect(dotted(source, 'foo.$UNKNOWN')).toBeUndefined();
        });

        it('should chain multiple special paths', () => {
            const source = { data: [[1, 2], [3, 4], [5, 6]] };
            expect(dotted(source, 'data.$FIRST.$LAST')).toBe(2);
        });

        it('should work with complex nested structures', () => {
            const source = {
                users: [
                    { name: 'Alice', roles: ['admin', 'user'] },
                    { name: 'Bob', roles: ['user'] },
                ],
            };
            expect(dotted(source, 'users.$0.roles.$FIRST')).toBe('admin');
            expect(dotted(source, 'users.$LAST.name')).toBe('Bob');
            expect(dotted(source, 'users.$LENGTH')).toBe(2);
        });
    });
});
