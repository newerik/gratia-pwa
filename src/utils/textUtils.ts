export const htmlToPlainText = (html: string | null): string => {
  if (!html) return '';
  return html
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&zwnj;/g, '')
    .replace(/\s+/g, ' ')
    .trim();
};

export const isContentEmpty = (html: string | null): boolean => {
  return htmlToPlainText(html) === '';
};
