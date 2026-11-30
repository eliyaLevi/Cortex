import { CodeChunkerService } from './code-chunker.service';

describe('CodeChunkerService', () => {
  const service = new CodeChunkerService();

  it('splits top-level TypeScript statements and preserves source locations', () => {
    const source = [
      'import { x } from "./x";',
      '',
      '// Explain the function',
      'export function greet() {',
      '  return x;',
      '}',
      '',
      'export class User {',
      '  name = "Ada";',
      '}',
      '// trailing comment',
    ].join('\n');

    expect(service.chunkFile('src/user.ts', source)).toEqual([
      {
        path: 'src/user.ts',
        startLine: 1,
        endLine: 1,
        text: 'import { x } from "./x";',
      },
      {
        path: 'src/user.ts',
        startLine: 3,
        endLine: 6,
        text: '// Explain the function\nexport function greet() {\n  return x;\n}',
      },
      {
        path: 'src/user.ts',
        startLine: 8,
        endLine: 11,
        text: 'export class User {\n  name = "Ada";\n}\n// trailing comment',
      },
    ]);
  });

  it('parses JSX expressions as part of their declaration', () => {
    expect(
      service.chunkFile(
        'src/view.jsx',
        'const View = () => <div />;\nexport default View;',
      ),
    ).toEqual([
      {
        path: 'src/view.jsx',
        startLine: 1,
        endLine: 1,
        text: 'const View = () => <div />;',
      },
      {
        path: 'src/view.jsx',
        startLine: 2,
        endLine: 2,
        text: 'export default View;',
      },
    ]);
  });

  it('retains comment-only files but skips empty files', () => {
    expect(service.chunkFile('notes.js', '\n// note\n')).toEqual([
      { path: 'notes.js', startLine: 2, endLine: 2, text: '// note' },
    ]);
    expect(service.chunkFile('empty.ts', ' \n')).toEqual([]);
  });

  it('rejects unsupported file types', () => {
    expect(() => service.chunkFile('image.png', 'data')).toThrow(
      'Unsupported source file: image.png',
    );
  });
});
