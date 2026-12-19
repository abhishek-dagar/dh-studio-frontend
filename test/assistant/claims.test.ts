import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// The site says only what the app's AI assistant does today (spec 0016, AC-11).
// Codex and Gemini CLI are found but not offered, the outside agents bridge is
// not shipped, and the web build has no assistant. `Gemini` alone is fine: it is
// an offered API key provider. YAML comments are checked too.
const FILES = [
  'src/content/benefits/04-assistant.md',
  'src/content/features/10-ai-assistant.md',
  'src/content/docs/app/ai-assistant.md',
  'src/content/privacy/privacy.md',
] as const;

const BANNED = ['Codex', 'Gemini CLI', 'MCP', 'Cursor', 'Claude Desktop', 'web build', 'web version', 'schema only by default'] as const;

const found = (text: string): readonly string[] => BANNED.filter((word) => text.toLowerCase().includes(word.toLowerCase()));

describe('AI assistant claims', () => {
  it.each(FILES)('%s names nothing the app does not offer', (file) => {
    expect(found(readFileSync(file, 'utf8'))).toEqual([]);
  });

  it('catches a banned name in any case', () => {
    expect(found('Works with codex and the Gemini CLI')).toEqual(['Codex', 'Gemini CLI']);
    expect(found('Anthropic, OpenAI or Gemini')).toEqual([]);
  });
});
