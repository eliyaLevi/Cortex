import { Injectable } from '@nestjs/common';
import * as path from 'node:path';
import * as ts from 'typescript';
import { scriptKinds } from './utils/consts';
import type { CodeChunk } from './utils/types';

export class UnsupportedSourceFileError extends Error {
  constructor(filePath: string) {
    super(`Unsupported source file: ${filePath}`);
  }
}

@Injectable()
export class CodeChunkerService {
  supportsFile(filePath: string): boolean {
    return scriptKinds[path.extname(filePath).toLowerCase()] !== undefined;
  }

  chunkFile(filePath: string, text: string): CodeChunk[] {
    const scriptKind = scriptKinds[path.extname(filePath).toLowerCase()];
    if (scriptKind === undefined) {
      throw new UnsupportedSourceFileError(filePath);
    }

    const sourceFile = ts.createSourceFile(
      filePath,
      text,
      ts.ScriptTarget.Latest,
      true,
      scriptKind,
    );
    const boundaries = sourceFile.statements.map((statement) => statement.end);
    if (boundaries.length === 0) {
      boundaries.push(text.length);
    } else {
      boundaries[boundaries.length - 1] = text.length;
    }

    const chunks: CodeChunk[] = [];
    let start = 0;
    for (const end of boundaries) {
      const segment = text.slice(start, end);
      const trimmed = segment.trim();
      if (trimmed) {
        const contentStart = start + segment.indexOf(trimmed);
        const contentEnd = contentStart + trimmed.length;
        chunks.push({
          path: filePath,
          startLine:
            sourceFile.getLineAndCharacterOfPosition(contentStart).line + 1,
          endLine:
            sourceFile.getLineAndCharacterOfPosition(contentEnd - 1).line + 1,
          text: trimmed,
        });
      }
      start = end;
    }
    return chunks;
  }
}
