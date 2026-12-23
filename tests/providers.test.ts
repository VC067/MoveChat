import { afterEach, describe, expect, it, vi } from 'vitest';
import { scrapeClaude } from '../src/content/scrapers/claude';
import { scrapeGemini } from '../src/content/scrapers/gemini';
import { scrapePerplexity } from '../src/content/scrapers/perplexity';
import { scrapeDeepSeek } from '../src/content/scrapers/deepseek';
import type { Message } from '../src/shared/types';

const code = '<pre><code class="language-python">def test():\n    return 1</code></pre>';
const answer = `<p><span>Hello </span><span>there</span></p>${code}`;
const providers = [
  { name: 'Claude', scrape: scrapeClaude, html: `<div data-testid="user-message">Question</div><div data-testid="assistant-message"><div class="prose">${answer}</div></div>` },
  { name: 'Gemini', scrape: scrapeGemini, html: `<user-query>Question</user-query><model-response>${answer}</model-response>` },
  { name: 'Perplexity', scrape: scrapePerplexity, html: `<span class="select-text">Question</span><div id="markdown-content-0"><div class="prose">${answer}</div></div>` },
  { name: 'DeepSeek', scrape: scrapeDeepSeek, html: `<div class="ds-virtual-list"><div data-virtual-list-item-key="0"><div class="ds-message"><div class="ds-collapsible-text">Question</div></div></div><div data-virtual-list-item-key="1"><div class="ds-message"><div class="ds-markdown ds-assistant-message-main-content">${answer}</div></div></div></div>` },
];

afterEach(() => vi.useRealTimers());

describe('shared converter compatibility', () => {
  it.each(providers)('$name keeps roles, text spacing and code', async ({ name, scrape, html }) => {
    document.body.innerHTML = html;
    document.title = 'Provider fixture';
    vi.spyOn(console, 'log').mockImplementation(() => {});
    if (name === 'DeepSeek') vi.useFakeTimers();
    const capture = scrape();
    if (name === 'DeepSeek') await vi.runAllTimersAsync();
    const result = await capture;
    expect(result.messages.map((message: Message) => message.role)).toEqual(['user', 'assistant']);
    expect(result.messages[1].content).toContain('Hello there');
    expect(result.messages[1].content).toContain('```python\ndef test():\n    return 1\n```');
  });
});

it('keeps Gemini uploads and ignores source chips and placeholder File labels', async () => {
  document.body.innerHTML = `
    <user-query>
      <div class="attachment-chip"></div>
      <div class="attachment-chip">File</div>
      <div class="file-chip-wrapper" aria-label="Open syllabus.pdf">
        <span class="file-pill">syllabus.pdf</span>
      </div>
      <div class="file-resource-chip">report.pdf</div>
      <a class="upload-file" href="blob:https://gemini.google.com/abc" download="notes.docx">Upload</a>
      Question about Gmail
    </user-query>
    <model-response>
      <p>No, it is not possible.</p>
      <div class="chip">Itsourcecode.com</div>
      <div class="chip">SyncSignature</div>
      <a class="citation-chip" href="https://reddit.com/r/gmail">Reddit</a>
      <a class="file-chip" href="https://docs.rs/tokio">docs.rs</a>
      <div class="chip"><a href="https://example.com/guide.html">guide.html</a></div>
      <sources-carousel>
        <div class="chip">ABLE</div>
        <div class="chip">Birmingham City University</div>
        <div class="chip">README.md</div>
      </sources-carousel>
    </model-response>
  `;
  document.title = 'Gemini fixture';
  const result = await scrapeGemini();
  expect(result.messages.map(message => message.role)).toEqual(['user', 'assistant']);
  expect(result.messages[0].files?.map(file => file.name)).toEqual(['syllabus.pdf', 'report.pdf', 'notes.docx']);
  expect(result.messages[1].files).toBeUndefined();
  expect(result.fileCount).toBe(3);
  expect(result.messages[1].content).toContain('No, it is not possible.');
  expect(result.messages[1].content).toContain('Reddit');
});

it('captures DeepSeek turns from overlapping scroll positions while the tab is hidden', async () => {
  vi.useFakeTimers();
  const visibility = vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);
  document.body.innerHTML = '<div class="ds-virtual-list"></div>';
  const scroller = document.querySelector<HTMLElement>('.ds-virtual-list')!;
  let top = 400;
  Object.defineProperties(scroller, {
    scrollHeight: { value: 600 },
    clientHeight: { value: 200 },
    scrollTop: { get: () => top, set: (value: number) => { top = Math.min(400, value); } },
  });
  const render = () => {
    const first = Math.floor(top / 100);
    const visible = first === 4 ? [4, 5] : [first];
    scroller.innerHTML = visible.map(i =>
      `<div data-virtual-list-item-key="${i}"><div class="ds-message">Turn ${i}</div></div>`
    ).join('');
  };
  scroller.addEventListener('scroll', render);
  render();
  try {
    const capture = scrapeDeepSeek();
    await vi.runAllTimersAsync();
    const result = await capture;
    expect(result.messages.map(message => message.content)).toEqual(
      Array.from({ length: 6 }, (_, i) => `Turn ${i}`)
    );
    expect(scroller.scrollTop).toBe(400);
  } finally {
    visibility.mockRestore();
  }
});
