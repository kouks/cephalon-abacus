import luaparse from 'luaparse';
import type { Expression, Statement, TableConstructorExpression } from 'luaparse';

/** A Lua value as plain data: a table with no keys is a list, any other an object. */
export type LuaValue = string | number | boolean | null | readonly LuaValue[] | LuaTable;
export type LuaTable = { readonly [key: string]: LuaValue };

/** `"…"` with its escapes, as Lua reads it. */
const stringOf = (raw: string): string =>
  String(JSON.parse(`"${raw.slice(1, -1).replaceAll(`\\'`, `'`)}"`));

const keyOf = (key: Expression): string => {
  if (key.type === 'StringLiteral') return stringOf(key.raw);
  if (key.type === 'NumericLiteral') return String(key.value);
  throw new Error(`A table key the importer can't read: ${key.type}`);
};

const tableOf = ({ fields }: TableConstructorExpression): LuaValue => {
  if (fields.every(({ type }) => type === 'TableValue')) return fields.map((f) => valueOf(f.value));
  return Object.fromEntries(
    fields.map((field, index): [string, LuaValue] => {
      if (field.type === 'TableKeyString') return [field.key.name, valueOf(field.value)];
      if (field.type === 'TableKey') return [keyOf(field.key), valueOf(field.value)];
      return [String(index + 1), valueOf(field.value)];
    }),
  );
};

const literalOf = (node: Expression): LuaValue | undefined => {
  if (node.type === 'StringLiteral') return stringOf(node.raw);
  if (node.type === 'NumericLiteral' || node.type === 'BooleanLiteral') return node.value;
  if (node.type === 'NilLiteral') return null;
  return undefined;
};

const isHuge = (node: Expression) =>
  node.type === 'MemberExpression' &&
  node.base.type === 'Identifier' &&
  node.base.name === 'math' &&
  node.identifier.name === 'huge';

/** The literals the wiki's data modules hold: tables, strings, numbers, booleans and `math.huge`. */
const valueOf = (node: Expression): LuaValue => {
  if (node.type === 'TableConstructorExpression') return tableOf(node);
  if (node.type === 'UnaryExpression' && node.operator === '-') {
    return -Number(valueOf(node.argument));
  }
  if (isHuge(node)) return Infinity;
  const literal = literalOf(node);
  if (literal !== undefined) return literal;
  throw new Error(`An expression the importer can't read: ${node.type}`);
};

/** The tables a module keeps in locals before it returns one (`local modData = { … }`). */
const localsOf = (body: readonly Statement[]): ReadonlyMap<string, Expression> =>
  new Map(
    body.flatMap((statement) =>
      statement.type === 'LocalStatement'
        ? statement.variables.flatMap((variable, index) => {
            const init = statement.init[index];
            return init === undefined ? [] : [[variable.name, init] as const];
          })
        : [],
    ),
  );

/** What a data module returns: `return { … }`, or a local it built (`return modData`). */
export const luaModule = (source: string): LuaValue => {
  const { body } = luaparse.parse(source);
  const returned = body.find((statement) => statement.type === 'ReturnStatement')?.arguments[0];
  const value = returned?.type === 'Identifier' ? localsOf(body).get(returned.name) : returned;
  if (value === undefined) throw new Error('A data module returns one table');
  return valueOf(value);
};
