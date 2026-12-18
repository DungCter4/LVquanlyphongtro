export interface SearchSuggestionItem {
  value: string;
  label: string;
  subLabel?: string;
  tag?: string;
  searchText?: string;
}

export interface HighlightSegment {
  text: string;
  match: boolean;
}

function stripVietnameseChar(ch: string): string {
  return ch
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase();
}

export function normalizeVietnamese(value?: string | number | null): string {
  if (value === null || value === undefined) return '';
  return value
    .toString()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase()
    .trim()
    .replace(/\s+/g, ' ');
}

export function matchesSearch(
  query: string,
  ...fields: Array<string | number | null | undefined>
): boolean {
  const q = normalizeVietnamese(query);
  if (!q) return true;

  const haystack = fields.map(normalizeVietnamese).filter(Boolean).join(' ');
  if (!haystack) return false;

  const tokens = q.split(' ').filter(Boolean);
  return tokens.every((token) => haystack.includes(token));
}

export function filterAndRankSuggestions(
  items: SearchSuggestionItem[],
  query: string,
  maxItems = 8
): SearchSuggestionItem[] {
  const q = normalizeVietnamese(query);
  if (!q) return [];

  const scored: Array<{ item: SearchSuggestionItem; rank: number; labelLen: number }> = [];
  const seen = new Set<string>();

  for (const item of items) {
    if (!item?.value?.trim()) continue;
    if (!matchesSearch(q, item.value, item.label, item.subLabel, item.tag, item.searchText)) {
      continue;
    }

    const dedupeKey = `${normalizeVietnamese(item.value)}|${normalizeVietnamese(item.subLabel)}|${normalizeVietnamese(item.tag)}`;
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);

    const normLabel = normalizeVietnamese(item.label);
    const normValue = normalizeVietnamese(item.value);
    const normTag = normalizeVietnamese(item.tag);

    let rank = 3;
    if (normLabel.startsWith(q) || normValue.startsWith(q) || normTag === q) {
      rank = 0;
    } else if (
      normLabel.split(' ').some((w) => w.startsWith(q)) ||
      normTag.startsWith(q)
    ) {
      rank = 1;
    } else if (normLabel.includes(q) || normValue.includes(q)) {
      rank = 2;
    }

    scored.push({ item, rank, labelLen: item.label.length });
  }

  scored.sort((a, b) => a.rank - b.rank || a.labelLen - b.labelLen);
  return scored.slice(0, maxItems).map((entry) => entry.item);
}

export function getHighlightSegments(text: string, query: string): HighlightSegment[] {
  if (!text) return [];
  const q = normalizeVietnamese(query);
  if (!q) return [{ text, match: false }];

  const tokens = Array.from(new Set(q.split(' ').filter(Boolean)));
  if (tokens.length === 0) return [{ text, match: false }];

  const source = text.normalize('NFC');
  const normChars: string[] = [];
  const origRanges: Array<[number, number]> = [];

  let i = 0;
  while (i < source.length) {
    const cp = source.codePointAt(i)!;
    const chLen = cp > 0xffff ? 2 : 1;
    const ch = source.slice(i, i + chLen);
    const stripped = stripVietnameseChar(ch);
    for (const sc of stripped) {
      normChars.push(sc);
      origRanges.push([i, i + chLen]);
    }
    i += chLen;
  }

  const normStr = normChars.join('');
  const ranges: Array<[number, number]> = [];

  for (const token of tokens) {
    let fromIdx = 0;
    while (fromIdx <= normStr.length - token.length) {
      const idx = normStr.indexOf(token, fromIdx);
      if (idx === -1) break;
      const start = origRanges[idx][0];
      const end = origRanges[idx + token.length - 1][1];
      ranges.push([start, end]);
      fromIdx = idx + token.length;
    }
  }

  if (ranges.length === 0) return [{ text: source, match: false }];

  ranges.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const merged: Array<[number, number]> = [ranges[0]];
  for (let k = 1; k < ranges.length; k++) {
    const prev = merged[merged.length - 1];
    const curr = ranges[k];
    if (curr[0] <= prev[1]) {
      prev[1] = Math.max(prev[1], curr[1]);
    } else {
      merged.push([curr[0], curr[1]]);
    }
  }

  const segments: HighlightSegment[] = [];
  let cursor = 0;
  for (const [start, end] of merged) {
    if (start > cursor) {
      segments.push({ text: source.slice(cursor, start), match: false });
    }
    segments.push({ text: source.slice(start, end), match: true });
    cursor = end;
  }
  if (cursor < source.length) {
    segments.push({ text: source.slice(cursor), match: false });
  }

  return segments;
}
