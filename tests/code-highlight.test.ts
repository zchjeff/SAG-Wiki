// @vitest-environment happy-dom
import{describe,expect,it}from 'vitest';
import{highlightHtml,normalizedLanguage}from '../src/lib/code-highlight';
import{renderMarkdown}from '../src/lib/markdown';

describe('code highlighting',()=>{
 it('highlights known languages',()=>{
  const html=highlightHtml('const answer = 42','javascript');
  expect(html).toContain('hljs-keyword');
  expect(html).toContain('hljs-number');
  expect(html).toContain('>const<');
 });
 it('normalizes picker aliases',()=>{
  expect(normalizedLanguage('html')).toBe('xml');
  expect(normalizedLanguage('js')).toBe('javascript');
  expect(normalizedLanguage('c++')).toBe('cpp');
  expect(normalizedLanguage('unknown-language')).toBe('');
 });
 it('escapes code instead of emitting markup',()=>{
  const html=highlightHtml('<script>alert(1)</script>','plaintext');
  expect(html).not.toContain('<script>');
 });
 it('highlights fenced code in rendered Markdown',()=>{
  const html=renderMarkdown('```js\nconst answer = 42\n```');
  expect(html).toContain('class="hljs-keyword"');
  expect(html).toContain('class="hljs-number"');
 });
 it('leaves mermaid blocks to the preview renderer',()=>{
  const html=renderMarkdown('```mermaid\ngraph TD; A-->B;\n```');
  expect(html).toContain('mermaid-diagram');
 });
});
