const BLOCK_TAGS = new Set(['P', 'DIV', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'BLOCKQUOTE', 'PRE']);

const isSpacerOnlyBlock = (element: Element): boolean => {
  let hasBr = false;
  for (const child of Array.from(element.childNodes)) {
    if (child.nodeType === Node.ELEMENT_NODE) {
      if ((child as Element).tagName === 'BR') {
        hasBr = true;
      } else {
        return false;
      }
    } else if (child.nodeType === Node.TEXT_NODE) {
      const normalized = (child.textContent ?? '')
        .replace(/\u00A0/g, ' ')
        .replace(/\u200C/g, '')
        .trim();
      if (normalized !== '') {
        return false;
      }
    }
  }
  return hasBr;
};

const serializeNodeToPlainText = (node: Node, lines: string[]): void => {
  if (node.nodeType === Node.TEXT_NODE) {
    const text = (node.textContent ?? '').replace(/\u00A0/g, ' ').replace(/\u200C/g, '');
    if (text) {
      lines.push(text);
    }
    return;
  }

  if (node.nodeType !== Node.ELEMENT_NODE) {
    return;
  }

  const element = node as Element;
  const tag = element.tagName;

  if (tag === 'BR') {
    lines.push('\n');
    return;
  }

  if (tag === 'HR') {
    const current = lines.join('');
    if (current && !current.endsWith('\n')) {
      lines.push('\n');
    }
    lines.push('\n');
    return;
  }

  if (tag === 'UL' || tag === 'OL') {
    const current = lines.join('');
    if (current && !current.endsWith('\n')) {
      lines.push('\n');
    }
    let orderedIndex = 1;
    for (const child of Array.from(element.childNodes)) {
      if (child.nodeType === Node.ELEMENT_NODE && (child as Element).tagName === 'LI') {
        const prefix = tag === 'OL' ? `${orderedIndex}. ` : '• ';
        orderedIndex += 1;
        const itemParts: string[] = [];
        for (const grandChild of Array.from(child.childNodes)) {
          serializeNodeToPlainText(grandChild, itemParts);
        }
        const itemText = itemParts.join('').trim();
        if (itemText) {
          lines.push(`${prefix}${itemText}\n`);
        }
      } else {
        serializeNodeToPlainText(child, lines);
      }
    }
    return;
  }

  if (BLOCK_TAGS.has(tag)) {
    const current = lines.join('');
    if (current && !current.endsWith('\n')) {
      lines.push('\n');
    }
    if (isSpacerOnlyBlock(element)) {
      lines.push('\n');
      return;
    }
    const startLen = lines.length;
    for (const child of Array.from(element.childNodes)) {
      serializeNodeToPlainText(child, lines);
    }
    const added = lines.slice(startLen).join('');
    if (added && !added.endsWith('\n')) {
      lines.push('\n');
    }
    return;
  }

  for (const child of Array.from(element.childNodes)) {
    serializeNodeToPlainText(child, lines);
  }
};

export const htmlToPlainText = (html: string | null): string => {
  if (!html) return '';

  if (typeof DOMParser !== 'undefined') {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const parts: string[] = [];
    for (const child of Array.from(doc.body.childNodes)) {
      serializeNodeToPlainText(child, parts);
    }
    return parts
      .join('')
      .replace(/[ \t]+\n/g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  }

  return html
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|li|h[1-6]|blockquote|pre)>/gi, '\n')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&zwnj;/g, '')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
};

export const isContentEmpty = (html: string | null): boolean => {
  return htmlToPlainText(html).trim() === '';
};

const legacyCopyToClipboard = (text: string): boolean => {
  if (typeof document === 'undefined') return false;
  const previousFocus =
    document.activeElement instanceof HTMLElement ? document.activeElement : null;
  const field = document.createElement('textarea');
  field.value = text;
  field.setAttribute('readonly', '');
  field.style.cssText = 'position:fixed;inset-block-start:0;opacity:0;pointer-events:none';
  document.body.append(field);
  field.select();
  field.setSelectionRange(0, text.length);
  try {
    return document.execCommand('copy');
  } catch {
    return false;
  } finally {
    field.remove();
    previousFocus?.focus({ preventScroll: true });
  }
};

export const copyTextToClipboard = async (text: string): Promise<boolean> => {
  if (!text) return false;
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      return legacyCopyToClipboard(text);
    }
  }
  return legacyCopyToClipboard(text);
};
