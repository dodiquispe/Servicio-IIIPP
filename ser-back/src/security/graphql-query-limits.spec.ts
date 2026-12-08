import { parse, validate, buildSchema } from 'graphql';
import { describe, expect, it } from 'vitest';
import depthLimit from 'graphql-depth-limit';
import { queryFieldLimit } from './graphql-query-limits.js';

const schema = buildSchema('type Query { a: Query, b: Query, value: String }');

describe('GraphQL query limits', () => {
  it('rejects operations deeper than ten fields', () => {
    const query = `{ ${'a { '.repeat(11)}value${' }'.repeat(11)} }`;
    expect(validate(schema, parse(query), [depthLimit(10)]).length).toBeGreaterThan(0);
  });

  it('rejects documents with more than the configured field count', () => {
    const query = '{ value value value }';
    expect(validate(schema, parse(query), [queryFieldLimit(2)]).length).toBeGreaterThan(0);
    expect(validate(schema, parse('{ value }'), [queryFieldLimit(2)])).toHaveLength(0);
  });
});
