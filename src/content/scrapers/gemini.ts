import type { Message, AttachedFile, Session } from '../../shared/types';
import { elementToMarkdown } from '../dom';
import { t } from '../../i18n';

// Wait for an image element to complete loading
function waitForImageLoad(img: HTMLImageElement, timeoutMs = 5000): Promise<void> {
  return new Promise((resolve) => {
    if (img.complete && img.naturalWidth > 0) {
      resolve();
      return;
    }
    const onLoad = () => { cleanup(); resolve(); };
    const onError = () => { cleanup(); resolve(); };
    const timer = setTimeout(() => { cleanup(); resolve(); }, timeoutMs);
    const cleanup = () => {
      img.removeEventListener('load', onLoad);
      img.removeEventListener('error', onError);
      clearTimeout(timer);
    };
    img.addEventListener('load', onLoad);
    img.addEventListener('error', onError);
  });
}

// Wait for an image to have valid dimensions (loaded and rendered)
function waitForImageReady(img: HTMLImageElement, timeoutMs = 8000): Promise<void> {
  return new Promise((resolve) => {
    if (img.naturalWidth > 0 && img.naturalHeight > 0) {
      resolve();
      return;
    }
    const start = Date.now();
    const check = () => {
      if (img.naturalWidth > 0 && img.naturalHeight > 0) {
        resolve();
      } else if (Date.now() - start > timeoutMs) {
        resolve();
      } else {
        requestAnimationFrame(check);
      }
    };
    requestAnimationFrame(check);
  });
}



// Get the effective image URL, handling lazy-loaded images
function getImageSrc(img: HTMLImageElement): string {
  const src = img.getAttribute('src') || '';
  if (src && !src.startsWith('data:image/svg') && src !== 'data:,') return src;

  const dataSrc = img.getAttribute('data-src') || img.getAttribute('data-lazy-src') || '';
  if (dataSrc) return dataSrc;

  const srcset = img.getAttribute('srcset') || '';
  if (srcset) {
    const firstEntry = srcset.split(',')[0].trim().split(/\s+/)[0];
    if (firstEntry) return firstEntry;
  }

  const bgImage = getComputedStyle(img).backgroundImage;
  if (bgImage && bgImage !== 'none') {
    const match = bgImage.match(/url\(["']?([^"')]+)["']?\)/);
    if (match) return match[1];
  }

  return src;
}

// Convert an image to base64 using Canvas first, then direct fetch, then background CORS proxy
async function imageToBase64(img: HTMLImageElement): Promise<string> {
  const src = getImageSrc(img);
  if (!src) return '';

  // Already base64
  if (src.startsWith('data:')) return src;

  // Wait until the image is loaded into the DOM
  await waitForImageLoad(img);

  // 1. Try canvas (works for same-origin)
  if (img.naturalWidth > 0 && img.naturalHeight > 0) {
    try {
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(img, 0, 0);
        const dataUrl = canvas.toDataURL('image/png');
        if (dataUrl && dataUrl !== 'data:,' && dataUrl.length > 100) {
          return dataUrl;
        }
      }
    } catch {
      // Tainted canvas — fall through
    }
  }

  // 2. Try direct fetch from content script (with timeout)
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const resp = await fetch(src, { signal: controller.signal, credentials: 'include' });
    clearTimeout(timer);
    if (resp.ok) {
      const blob = await resp.blob();
      return await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result as string);
        reader.onerror = reject;
        reader.readAsDataURL(blob);
      });
    }
  } catch {
    // Cross-origin blocked / timeout — fall through
  }

  // 3. Background CORS proxy (with timeout)
  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      resolve('');
    }, 5000);
    chrome.runtime.sendMessage({ action: 'FETCH_IMAGE_BASE64', url: src }, (resp) => {
      clearTimeout(timer);
      resolve(resp?.base64 || '');
    });
  });
}

const UPLOADED_FILE_EXTENSIONS = new Set([
  'pdf', 'doc', 'docx', 'ppt', 'pptx', 'xls', 'xlsx', 'csv', 'txt', 'md', 'markdown', 'rtf',
  'odt', 'ods', 'odp', 'pages', 'numbers', 'key', 'png', 'jpg', 'jpeg', 'gif', 'webp', 'svg',
  'heic', 'bmp', 'tif', 'tiff', 'mp3', 'mp4', 'wav', 'mov', 'webm', 'zip', 'rar', '7z', 'gz',
  'tar', 'json', 'xml', 'html', 'htm', 'css', 'js', 'ts', 'py', 'java', 'c', 'cpp', 'go', 'rs',
  'rb', 'sh', 'yml', 'yaml', 'log', 'epub',
]);

const SOURCE_CONTAINER_TAGS = new Set([
  'sources-list',
  'sources-carousel',
  'source-inline-chips',
  'source-footnote',
  'citation-chip',
]);
const SOURCE_TOKEN_PATTERN = /(?:^|[-_\s])(sources?|citations?)(?:$|[-_\s])/i;

function hasUploadedFileExtension(name: string): boolean {
  const extension = name.match(/\.([a-z0-9]{1,8})$/i)?.[1].toLowerCase();
  return !!extension && UPLOADED_FILE_EXTENSIONS.has(extension);
}

function isSourceOrCitation(pill: Element): boolean {
  let node: Element | null = pill;
  while (node && node !== document.body) {
    if (SOURCE_CONTAINER_TAGS.has(node.tagName.toLowerCase())) return true;
    const className = typeof node.className === 'string' ? node.className : '';
    const testId = node.getAttribute('data-test-id') || node.getAttribute('data-testid') || '';
    if (SOURCE_TOKEN_PATTERN.test(className) || SOURCE_TOKEN_PATTERN.test(testId)) return true;
    node = node.parentElement;
  }
  return false;
}

function isExternalWebLink(pill: Element): boolean {
  const anchors: HTMLAnchorElement[] = pill instanceof HTMLAnchorElement
    ? [pill]
    : Array.from(pill.querySelectorAll('a[href]'));
  if (anchors.length === 0) return false;
  return anchors.every((anchor) => {
    if (anchor.hasAttribute('download')) return false;
    const href = (anchor.getAttribute('href') || '').trim();
    return /^https?:\/\//i.test(href);
  });
}

// Gemini source chips use the same classes as uploads, but their labels are site names
// or external web links. Keep a chip only when it names a real uploaded file or points
// at a blob/data download.
function uploadedFileName(pill: Element): string | null {
  if (isSourceOrCitation(pill)) return null;

  const link = pill instanceof HTMLAnchorElement
    ? pill
    : pill.querySelector('a[download], a[href^="blob:"], a[href^="data:"]');
  const downloadName = link?.getAttribute('download')?.trim();
  if (downloadName && hasUploadedFileExtension(downloadName)) return downloadName;

  const href = link?.getAttribute('href') || '';
  if (href.startsWith('blob:') || href.startsWith('data:')) {
    const fromUrl = decodeURIComponent(href.split('/').pop()?.split('?')[0] || '');
    if (hasUploadedFileExtension(fromUrl)) return fromUrl;
  }

  if (isExternalWebLink(pill)) return null;

  const label = (pill.getAttribute('aria-label') || pill.textContent || '').replace(/\s+/g, ' ').trim();
  if (!label || label.length > 180 || pill.querySelector('p, pre, user-query, model-response')) return null;
  if (hasUploadedFileExtension(label)) return label;
  const token = label.split(' ').at(-1) || '';
  return hasUploadedFileExtension(token) ? token : null;
}

export const scrapeGemini = async (
  onProgress?: (current: number, total: number, step: string) => void
): Promise<Omit<Session, 'id' | 'platform'>> => {
  onProgress?.(0, 1, t('progress_finding_platform_messages', { platform: 'Gemini' }));

  const querySelectors = [
    'user-query',
    'model-response',
    'gmp-user-query',
    'gmp-model-response',
    '.query-content',
    '.response-content',
    'message-content',
    '.message-content',
    '[data-test-id="user-query"]',
    '[data-test-id="model-response"]',
    '.user-query-container',
    '.model-response-container',
    '.user-query-content',
    '.model-response-text'
  ];

  let rawBlocks = Array.from(document.querySelectorAll(querySelectors.join(', ')));

  // Fallback: search within conversation containers if specific component tags/classes were missed
  if (rawBlocks.length === 0) {
    const fallbackBlocks = document.querySelectorAll(
      'conversation-container > *, chat-history > *, .conversation-container > *, [class*="conversation"] > [class*="message"]'
    );
    rawBlocks = Array.from(fallbackBlocks);
  }

  if (rawBlocks.length === 0) {
    throw new Error(t('error_gemini_no_messages'));
  }

  // Deduplicate: remove blocks that are children of other selected blocks
  const messageBlocks = rawBlocks.filter(block => {
    return !rawBlocks.some(other => other !== block && other.contains(block));
  });

  onProgress?.(0, messageBlocks.length, t('progress_loading_images'));

  // Quick pre-load of images on the page (1.5s max timeout)
  const allPageImages = Array.from(document.querySelectorAll('img')) as HTMLImageElement[];
  await Promise.all(allPageImages.map(img => waitForImageLoad(img, 1500)));

  const messages: Message[] = [];
  let imageCount = 0;
  let fileCount = 0;

  for (let i = 0; i < messageBlocks.length; i++) {
    const block = messageBlocks[i];
    onProgress?.(i + 1, messageBlocks.length, t('progress_processing_message', { current: i + 1, total: messageBlocks.length }));

    const tag = block.tagName.toLowerCase();
    const testId = block.getAttribute('data-test-id') || '';

    const isUserExplicit =
      tag === 'user-query' ||
      tag === 'gmp-user-query' ||
      block.classList.contains('query-content') ||
      block.classList.contains('user-query-container') ||
      block.classList.contains('user-query-content') ||
      testId === 'user-query' ||
      block.closest('user-query, gmp-user-query, [data-test-id="user-query"]') !== null;

    const isAssistantExplicit =
      tag === 'model-response' ||
      tag === 'gmp-model-response' ||
      block.classList.contains('response-content') ||
      block.classList.contains('model-response-container') ||
      block.classList.contains('model-response-text') ||
      testId === 'model-response' ||
      block.closest('model-response, gmp-model-response, [data-test-id="model-response"]') !== null;

    let role: 'user' | 'assistant' = 'user';
    if (isAssistantExplicit && !isUserExplicit) {
      role = 'assistant';
    }

    // Clone the element and clean UI toolbar buttons (copy, thumbs up, etc.) before markdown conversion
    const cleanBlock = block.cloneNode(true) as HTMLElement;
    cleanBlock.querySelectorAll(
      '.action-buttons, .response-footer, .response-actions, footer, mat-icon, google-material-icon, .tools-container, [aria-label*="Copy"], [aria-label*="Listen"], [aria-label*="Good response"], [aria-label*="Bad response"], button'
    ).forEach(el => el.remove());

    const text = elementToMarkdown(cleanBlock);
    if (!text.trim() && cleanBlock.querySelectorAll('img').length === 0) {
      continue;
    }

    const files: AttachedFile[] = [];

    // Find broadest container for this block
    let current = block.parentElement;
    let messageContainer = block as HTMLElement;
    while (current && current !== document.body) {
      const containsOther = messageBlocks.some(b => b !== block && current!.contains(b));
      if (containsOther) break;
      messageContainer = current;
      current = current.parentElement;
    }

    // Collect images
    const imgSet = new Set<HTMLImageElement>();
    messageContainer.querySelectorAll('img').forEach(img => imgSet.add(img as HTMLImageElement));
    messageContainer.querySelectorAll('[style*="background-image"]').forEach(el => {
      const bg = getComputedStyle(el).backgroundImage;
      if (bg && bg !== 'none') {
        const match = bg.match(/url\(["']?([^"')]+)["']?\)/);
        if (match && match[1]) {
          const syntheticImg = new Image();
          syntheticImg.src = match[1];
          imgSet.add(syntheticImg);
        }
      }
    });

    for (const img of Array.from(imgSet)) {
      const src = getImageSrc(img);
      const alt = img.getAttribute('alt') || '';

      const isAvatarOrProfile =
        src.includes('profile') ||
        src.includes('avatar') ||
        src.includes('logo') ||
        alt.toLowerCase().includes('avatar') ||
        alt.toLowerCase().includes('profile') ||
        img.closest('[class*="avatar"]') !== null;

      if (isAvatarOrProfile) continue;

      if (src) {
        await waitForImageReady(img, 1500);
        const base64 = await imageToBase64(img);

        if (base64 && base64.length > 100) {
          const isDup = files.some(f => f.content === base64);
          if (!isDup) {
            files.push({
              name: alt || `gemini-image-${imageCount + 1}.png`,
              type: 'image/png',
              content: base64
            });
            imageCount++;
          }
        } else if (src && !src.startsWith('data:')) {
          files.push({
            name: alt || `gemini-image-${imageCount + 1}.png`,
            type: 'image/url',
            content: src,
            size: 0
          });
          imageCount++;
        }
      }
    }

    const filePills = Array.from(messageContainer.querySelectorAll('[class*="attachment"], [class*="chip"], [class*="file"]'));
    const pillNames = filePills.map(pill => ({ pill, name: uploadedFileName(pill) }));
    for (const { pill, name } of pillNames) {
      if (!name) continue;
      // Skip outer wrappers when a matching descendant pill already names an uploaded file.
      const hasMatchedChild = pillNames.some(other => other.pill !== pill && other.name !== null && pill.contains(other.pill));
      if (hasMatchedChild) continue;
      if (!files.some(f => f.name === name)) {
        files.push({
          name,
          type: 'application/octet-stream'
        });
        fileCount++;
      }
    }

    messages.push({
      role,
      content: text.trim(),
      files: files.length > 0 ? files : undefined
    });
  }

  let title = document.title || 'Gemini Handoff';
  if (title === 'Gemini' || title.trim() === '') {
    const firstUserMsg = messages.find(m => m.role === 'user');
    title = firstUserMsg ? firstUserMsg.content.substring(0, 40) + '...' : 'Gemini Handoff';
  }

  return {
    title,
    messages,
    messageCount: messages.length,
    imageCount,
    fileCount,
    savedAt: new Date().toISOString(),
    startedAt: new Date().toISOString()
  };
};
