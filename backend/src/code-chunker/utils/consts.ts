import { ScriptKind } from 'typescript';

export const scriptKinds: Record<string, ScriptKind> = {
  '.ts': ScriptKind.TS,
  '.tsx': ScriptKind.TSX,
  '.mts': ScriptKind.TS,
  '.cts': ScriptKind.TS,
  '.js': ScriptKind.JS,
  '.jsx': ScriptKind.JSX,
  '.mjs': ScriptKind.JS,
  '.cjs': ScriptKind.JS,
};
