import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * src/sim은 같은 입력이면 모든 기기에서 같은 결과를 내야 한다.
 * 화면·시간·네트워크·브라우저마다 결과가 다를 수 있는 수학 함수를 쓰면 여기서 실패한다.
 */
const ALLOWED_MATH = new Set(['abs', 'min', 'max', 'floor', 'trunc', 'sign', 'imul']);
const FORBIDDEN =
  /\b(Date|performance|window|document|navigator|localStorage|fetch|WebSocket|setTimeout|setInterval|requestAnimationFrame|crypto|THREE)\b/g;

function findViolations(source: string): string[] {
  const code = source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  const found = [...code.matchAll(FORBIDDEN)].map((m) => m[0]);
  for (const m of code.matchAll(/\bMath\b(?:\s*\.\s*(\w+))?/g)) {
    if (!m[1] || !ALLOWED_MATH.has(m[1])) found.push(m[0]);
  }
  for (const m of code.matchAll(/(?:\bfrom|\bimport)\s*\(?\s*['"]([^'"]+)['"]/g)) {
    // 같은 sim 폴더와 순수 데이터(src/data)만 불러올 수 있다.
    if (!/^(\.\/|(\.\.\/)+data\/)/.test(m[1]!)) found.push(`import ${m[1]}`);
  }
  return found;
}

describe('전투 계산(src/sim) 분리 규칙', () => {
  const root = join(import.meta.dirname, '../src/sim');
  const files = readdirSync(root, { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.ts'));

  it('검사할 파일이 있다', () => expect(files.length).toBeGreaterThan(0));

  it.each(files)('%s 에 금지된 기능이 없다', (file) => {
    expect(findViolations(readFileSync(join(root, file), 'utf8'))).toEqual([]);
  });

  it('검사기가 위반을 실제로 잡아낸다', () => {
    expect(findViolations('Math.random()')).toHaveLength(1);
    expect(findViolations('const { sin } = Math;')).toHaveLength(1);
    expect(findViolations('Date.now()')).toHaveLength(1);
    expect(findViolations("import * as T from 'three'")).toHaveLength(1);
    expect(findViolations("import { x } from '../render/x'")).toHaveLength(1);
    expect(findViolations("import { x } from '../data/x'; // Math.sin 금지\nMath.abs(1)")).toEqual([]);
  });
});
