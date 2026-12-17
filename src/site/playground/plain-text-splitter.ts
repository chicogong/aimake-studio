export interface PlainTextSplitOptions {
  template?: string;
  aspect?: string;
  locale?: string;
  maxUnitsPerSlide?: number;
}

export interface PlainTextSplitResult {
  markdown: string;
  slideCount: number;
  title: string;
}

/**
 * Determine whether raw pasted text should trigger the non-intrusive
 * plain-text-to-slides suggestion banner.
 *
 * Self-contained pure function so it can be imported in Node/Vitest
 * and inlined directly into the browser playground bundle via `.toString()`.
 */
export function shouldSuggestPlainTextSplit(text: string): boolean {
  const normalized = String(text || '').replace(/\r\n?/g, '\n').trim();
  if (!normalized) return false;

  // Already has YAML frontmatter or explicit slide separators
  if (/^---\s*\n[\s\S]*?\n---(?:\s*\n|$)/.test(normalized)) return false;
  if (/(?:^|\n)---+\s*(?:\n|$)/.test(normalized)) return false;

  const nonWsLen = normalized.replace(/\s+/g, '').length;
  if (nonWsLen >= 120) return true;

  const lines = normalized.split('\n');
  let units = 0;
  let inParagraph = false;
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      inParagraph = false;
      continue;
    }
    const isHeading = /^#{1,6}\s+\S/.test(line);
    const isList = /^(?:[-*•·]|\d+[.)、])\s+\S/.test(line) || /^[-*]\s*\[[ xX]\]\s+\S/.test(line);
    if (isHeading || isList) {
      units += 1;
      inParagraph = false;
    } else if (!inParagraph) {
      units += 1;
      inParagraph = true;
    }
  }

  return units >= 4;
}

/**
 * Deterministically split raw plain text or unpaginated Markdown into a valid
 * multi-slide `.deck.md` document (cover + structured interior cards + closing card).
 *
 * Self-contained pure function so it can be imported in Node/Vitest
 * and inlined directly into the browser playground bundle via `.toString()`.
 */
export function splitPlainTextToDeck(
  text: string,
  options: PlainTextSplitOptions = {}
): PlainTextSplitResult {
  const template = options.template || 'xhs-swiss-grid';
  const aspect = options.aspect || '3:4';
  const locale = options.locale || 'zh-CN';
  const isEnglish = locale.toLowerCase().startsWith('en');
  const maxUnitsPerSlide = Math.max(2, Math.min(6, Number(options.maxUnitsPerSlide) || 3));
  const charBudgetPerSlide = aspect === '16:9' ? 230 : 185;

  const normalized = String(text || '')
    .replace(/\r\n?/g, '\n')
    .replace(/^---\s*\n[\s\S]*?\n---\s*\n?/, '')
    .trim();

  const fallbackTitle = isEnglish ? 'Untitled Visual Deck' : '未命名主题卡片';
  if (!normalized) {
    const emptyDeck = [
      '---',
      'title: ' + JSON.stringify(fallbackTitle),
      'template: ' + template,
      'aspect: ' + aspect,
      'locale: ' + locale,
      '---',
      '',
      '<!-- scene: cover | layout: cover | eyebrow: DECK -->',
      '# ' + fallbackTitle,
      '',
      '- ' + (isEnglish ? 'Start adding your core points here.' : '在这里写下你想分享的核心要点。'),
    ].join('\n');
    return { markdown: emptyDeck, slideCount: 1, title: fallbackTitle };
  }

  const cleanHeadingText = (raw: string): string =>
    raw
      .replace(/^#{1,6}\s+/, '')
      .replace(/^[【\[]\s*([^】\]]+)\s*[】\]]$/, '$1')
      .replace(/\s+/g, ' ')
      .trim();

  const cleanListPrefix = (raw: string): string =>
    raw
      .replace(/^[-*]\s*\[[ xX]\]\s+/, '')
      .replace(/^(?:[-*•·]|\d+[.)、])\s+/, '')
      .trim();

  const truncate = (str: string, maxLen: number): string => {
    const chars = Array.from(str.trim());
    return chars.length <= maxLen ? str.trim() : chars.slice(0, maxLen - 1).join('').trim() + '…';
  };

  const splitLongParagraph = (para: string, maxLen: number): string[] => {
    if (para.length <= maxLen) return [para];
    const sentences = para
      .split(/(?<=[。！？.!?;；])\s*/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (sentences.length <= 1) {
      const chunks: string[] = [];
      const chars = Array.from(para);
      for (let i = 0; i < chars.length; i += maxLen) {
        chunks.push(chars.slice(i, i + maxLen).join('').trim());
      }
      return chunks.filter(Boolean);
    }
    const grouped: string[] = [];
    let current = '';
    for (const sentence of sentences) {
      if (current && current.length + sentence.length > maxLen) {
        grouped.push(current);
        current = sentence;
      } else {
        current = current ? current + (isEnglish ? ' ' : '') + sentence : sentence;
      }
    }
    if (current) grouped.push(current);
    return grouped;
  };

  const rawLines = normalized.split('\n');
  const nonEmptyLines = rawLines.map((l) => l.trim()).filter(Boolean);

  // Detect genre to tailor eyebrows, section labels, and closing CTA
  const numberedStepCount = nonEmptyLines.filter((l) =>
    /^(?:\d+[.)、]|第[一二三四五六七八九十\d]+[步点阶段章]|Step\s*\d+|[-*]\s*\[[ xX]\])/i.test(l)
  ).length;
  const kvLineCount = nonEmptyLines.filter((l) =>
    /^[^：:\n]{2,14}[：:]\s*\S+/.test(l) && !/^https?:/i.test(l)
  ).length;

  const isTutorial =
    numberedStepCount >= 3 ||
    /(?:教程|指南|步骤|清单|攻略|上手|如何|怎么|Checklist|Guide|Tutorial|How to)/i.test(
      nonEmptyLines.slice(0, 3).join(' ')
    );
  const isProduct =
    !isTutorial &&
    (kvLineCount >= 2 ||
      /(?:探店|咖啡|烘焙|门店|店铺|上新|新品|产品|售价|价格|人均|地址|营业时间|亮点|卖点|套餐|限时|Cafe|Store|Product|Launch)/i.test(
        normalized
      ));
  const genre: 'tutorial' | 'product' | 'essay' = isTutorial
    ? 'tutorial'
    : isProduct
      ? 'product'
      : 'essay';

  // Extract deck title and optional lead subtitle
  let title = fallbackTitle;
  let subtitle = '';
  let bodyStartIdx = 0;

  while (bodyStartIdx < rawLines.length && !rawLines[bodyStartIdx].trim()) bodyStartIdx++;

  if (bodyStartIdx < rawLines.length) {
    const firstLine = rawLines[bodyStartIdx].trim();
    const isFirstList = /^(?:[-*•·]|\d+[.)、])\s+\S/.test(firstLine);
    if (/^#\s+\S/.test(firstLine)) {
      title = cleanHeadingText(firstLine);
      bodyStartIdx++;
    } else if (!isFirstList && Array.from(firstLine).length <= 44) {
      title = cleanHeadingText(firstLine);
      bodyStartIdx++;
    } else {
      const firstSentence = firstLine.split(/[。！？.!?]/)[0] || firstLine;
      title = truncate(cleanListPrefix(firstSentence), 28);
    }
  }

  while (bodyStartIdx < rawLines.length && !rawLines[bodyStartIdx].trim()) bodyStartIdx++;
  if (bodyStartIdx < rawLines.length) {
    const secondLine = rawLines[bodyStartIdx].trim();
    if (/^##\s+\S/.test(secondLine) && rawLines.slice(bodyStartIdx + 1).some((l) => l.trim())) {
      const restHasH2 = rawLines.slice(bodyStartIdx + 1).some((l) => /^##\s+\S/.test(l.trim()));
      if (!restHasH2) {
        subtitle = cleanHeadingText(secondLine);
        bodyStartIdx++;
      }
    } else if (
      !/^(?:#{1,6}\s|[-*•·]\s|\d+[.)、]\s|>)/.test(secondLine) &&
      Array.from(secondLine).length <= 58 &&
      nonEmptyLines.length >= 4 &&
      !/^[^：:\n]{2,14}[：:]\s*\S+/.test(secondLine)
    ) {
      subtitle = secondLine;
      bodyStartIdx++;
    }
  }

  interface UnitItem {
    kind: 'bullet' | 'para' | 'quote' | 'kv';
    text: string;
  }
  interface SectionGroup {
    heading: string;
    items: UnitItem[];
  }

  const sections: SectionGroup[] = [];
  let currentSection: SectionGroup = { heading: '', items: [] };
  let paraBuf: string[] = [];

  const flushPara = () => {
    if (!paraBuf.length) return;
    const joined = paraBuf.join(isEnglish ? ' ' : '').trim();
    paraBuf = [];
    if (!joined) return;
    const pieces = splitLongParagraph(joined, 125);
    for (const p of pieces) {
      currentSection.items.push({ kind: 'para', text: p });
    }
  };

  const pushSection = (heading: string) => {
    flushPara();
    if (currentSection.heading || currentSection.items.length > 0) {
      sections.push(currentSection);
    }
    currentSection = { heading, items: [] };
  };

  for (let i = bodyStartIdx; i < rawLines.length; i++) {
    const line = rawLines[i].trim();
    if (!line) {
      flushPara();
      continue;
    }

    const isMdHeading = /^#{1,3}\s+\S/.test(line);
    const isBracketHeading =
      /^[【\[][^】\]]{2,22}[】\]]$/.test(line) ||
      /^(?:[一二三四五六七八九十]+、|Part\s*\d+[:：]?\s*)\S+/i.test(line);

    if (isMdHeading || isBracketHeading) {
      pushSection(cleanHeadingText(line));
      continue;
    }

    if (line.startsWith('>')) {
      flushPara();
      const q = line.replace(/^>\s*/, '').trim();
      if (q) currentSection.items.push({ kind: 'quote', text: q });
      continue;
    }

    if (/^(?:[-*•·]|\d+[.)、])\s+\S/.test(line) || /^[-*]\s*\[[ xX]\]\s+\S/.test(line)) {
      flushPara();
      const itemText = cleanListPrefix(line);
      if (itemText) currentSection.items.push({ kind: 'bullet', text: itemText });
      continue;
    }

    const kvMatch = !/^https?:/i.test(line) ? line.match(/^([^：:\n]{2,14})[：:]\s*(.+)$/) : null;
    if (kvMatch && line.length <= 90) {
      flushPara();
      currentSection.items.push({
        kind: 'kv',
        text: '**' + kvMatch[1].trim() + '**：' + kvMatch[2].trim(),
      });
      continue;
    }

    paraBuf.push(line);
  }
  flushPara();
  if (currentSection.heading || currentSection.items.length > 0) {
    sections.push(currentSection);
  }

  // Extract a concise title for an unlabeled interior slide
  const deriveSlideTitle = (
    items: UnitItem[],
    sectionHeading: string,
    slideIndex: number,
    partIndex: number
  ): string => {
    if (sectionHeading) {
      return partIndex > 0 ? sectionHeading + ' (' + (partIndex + 1) + ')' : sectionHeading;
    }
    const first = items[0]?.text.replace(/\*\*/g, '') || '';
    const colonLead = first.match(/^([^：:—–-]{3,20})[：:—–-]/);
    if (colonLead) return colonLead[1].trim();
    const sentenceLead = first.split(/[。！？.!?，,]/)[0] || first;
    if (Array.from(sentenceLead).length >= 4 && Array.from(sentenceLead).length <= 22) {
      return sentenceLead.trim();
    }
    if (genre === 'tutorial') {
      return isEnglish ? 'Step Group ' + slideIndex : '核心步骤 ' + String(slideIndex).padStart(2, '0');
    }
    if (genre === 'product') {
      return isEnglish ? 'Highlights ' + slideIndex : '亮点解析 ' + String(slideIndex).padStart(2, '0');
    }
    return isEnglish ? 'Key Insight ' + slideIndex : '核心观点 ' + String(slideIndex).padStart(2, '0');
  };

  interface BuiltSlide {
    scene: string;
    layout: string;
    eyebrow: string;
    title: string;
    subtitle?: string;
    bullets: string[];
    quote?: string;
  }

  const genreEyebrow =
    genre === 'tutorial'
      ? isEnglish
        ? 'ACTION GUIDE'
        : '实操清单'
      : genre === 'product'
        ? isEnglish
          ? 'FEATURED PICK'
          : '好物与探店'
        : isEnglish
          ? 'ESSAY NOTES'
          : '深度观点';

  const interiorSlides: BuiltSlide[] = [];
  let interiorCounter = 1;

  for (const section of sections) {
    if (!section.items.length && section.heading) {
      interiorSlides.push({
        scene: 'section-' + interiorCounter,
        layout: 'bullets',
        eyebrow: genreEyebrow + ' · ' + String(interiorCounter).padStart(2, '0'),
        title: section.heading,
        bullets: [section.heading],
      });
      interiorCounter++;
      continue;
    }

    const chunks: UnitItem[][] = [];
    let currentChunk: UnitItem[] = [];
    let currentChars = 0;

    for (const item of section.items) {
      const itemLen = item.text.length;
      if (
        currentChunk.length > 0 &&
        (currentChunk.length >= maxUnitsPerSlide || currentChars + itemLen > charBudgetPerSlide)
      ) {
        chunks.push(currentChunk);
        currentChunk = [];
        currentChars = 0;
      }
      currentChunk.push(item);
      currentChars += itemLen;
    }
    if (currentChunk.length > 0) chunks.push(currentChunk);

    chunks.forEach((chunk, partIdx) => {
      const quotes = chunk.filter((u) => u.kind === 'quote').map((u) => u.text);
      const points = chunk.filter((u) => u.kind !== 'quote').map((u) => u.text);
      const slideTitle = deriveSlideTitle(chunk, section.heading, interiorCounter, partIdx);
      interiorSlides.push({
        scene: 'slide-' + interiorCounter,
        layout: quotes.length > 0 && points.length === 0 ? 'quote' : 'bullets',
        eyebrow: genreEyebrow + ' · ' + String(interiorCounter).padStart(2, '0'),
        title: slideTitle,
        bullets: points,
        quote: quotes[0],
      });
      interiorCounter++;
    });
  }

  // Ensure at least one interior slide exists when text was a single long block
  if (interiorSlides.length === 0) {
    const fallbackPoints = splitLongParagraph(normalized, 90);
    interiorSlides.push({
      scene: 'slide-1',
      layout: 'bullets',
      eyebrow: genreEyebrow + ' · 01',
      title: isEnglish ? 'Core Takeaways' : '核心要点拆解',
      bullets: fallbackPoints.slice(0, maxUnitsPerSlide),
    });
  }

  // Cover slide
  const coverHighlights = interiorSlides
    .slice(0, 3)
    .map((s) => truncate(s.title, 28));
  const coverSubtitle =
    subtitle ||
    (genre === 'tutorial'
      ? isEnglish
        ? 'Structured step-by-step checklist ready to follow'
        : '按步骤拆解的清晰行动清单，一眼抓重点'
      : genre === 'product'
        ? isEnglish
          ? 'Key highlights, specs, and practical visit notes'
          : '核心卖点、细节亮点与实用体验速览'
        : isEnglish
          ? 'Core arguments structured into digestible visual cards'
          : '将长文主旨按逻辑拆分为清晰易读的观点卡片');

  const coverSlide: BuiltSlide = {
    scene: 'cover',
    layout: 'cover',
    eyebrow: genreEyebrow,
    title,
    subtitle: coverSubtitle,
    bullets: coverHighlights.map((h, i) => '**0' + (i + 1) + '** ' + h),
  };

  // Closing summary / CTA slide
  const closingTitle =
    genre === 'tutorial'
      ? isEnglish
        ? 'Action Checklist & Next Step'
        : '行动清单与下一步'
      : genre === 'product'
        ? isEnglish
          ? 'Quick Visit & Experience Summary'
          : '亮点回顾与体验速览'
        : isEnglish
          ? 'Key Takeaways Recap'
          : '核心结论回顾';

  const closingBullets = interiorSlides
    .slice(0, 3)
    .map((s) => s.title + (s.bullets[0] ? '：' + truncate(s.bullets[0].replace(/\*\*/g, ''), 34) : ''));

  const closingSlide: BuiltSlide = {
    scene: 'outro',
    layout: 'outro',
    eyebrow: isEnglish ? 'SUMMARY' : '总结',
    title: closingTitle,
    subtitle:
      genre === 'tutorial'
        ? isEnglish
          ? 'Save this deck and check off each step in order.'
          : '收藏这份卡片清单，按顺序逐条落地执行。'
        : genre === 'product'
          ? isEnglish
            ? 'Bookmark these highlights before your next visit or launch.'
            : '保存这份亮点速览，随时分享或回看关键信息。'
          : isEnglish
            ? 'One source draft, structured for visual clarity and sharing.'
            : '一篇原稿拆解为多页图卡，直接导出高清图文或演示稿。',
    bullets: closingBullets,
  };

  const allSlides = [coverSlide, ...interiorSlides, closingSlide];

  const renderSlide = (slide: BuiltSlide): string => {
    const lines = [
      '<!-- scene: ' + slide.scene + ' | layout: ' + slide.layout + ' | eyebrow: ' + slide.eyebrow + ' -->',
      '# ' + slide.title,
    ];
    if (slide.subtitle) lines.push('## ' + slide.subtitle);
    if (slide.bullets.length > 0) {
      lines.push('');
      for (const b of slide.bullets) {
        lines.push('- ' + b);
      }
    }
    if (slide.quote) {
      lines.push('');
      lines.push('> ' + slide.quote);
    }
    return lines.join('\n');
  };

  const frontmatter = [
    '---',
    'title: ' + JSON.stringify(title),
    'template: ' + template,
    'aspect: ' + aspect,
    'locale: ' + locale,
    '---',
  ].join('\n');

  const markdown = frontmatter + '\n\n' + allSlides.map(renderSlide).join('\n\n---\n\n') + '\n';

  return {
    markdown,
    slideCount: allSlides.length,
    title,
  };
}
