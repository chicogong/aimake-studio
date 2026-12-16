export interface ReaderCitation {
  text: string;
  href?: string;
  hint?: string;
}

// Also embedded in the browser-only Playground, so the two functions have no runtime imports.
export function readerCitation(raw: string | undefined, label?: string, locale = 'zh-CN'): ReaderCitation | undefined {
  const value = raw?.trim();
  if (!value) return;
  const local = /^(?:[.~]{1,2}[/\\]|[/\\]|[a-z]:[/\\]|file:|(?:wiki|sources|raw|vault)[/\\])/i;
  const name = label?.trim();
  const publicName = name && !local.test(name) ? name : undefined;
  if (/^https?:\/\//i.test(value)) {
    try {
      const url = new URL(value);
      const loopback = /^(?:localhost|.+\.localhost|127(?:\.[0-9]{1,3}){3}|\[::1\])$/i.test(url.hostname);
      if (!url.username && !url.password && !loopback) return { text: publicName || url.hostname, href: url.href };
    } catch { /* Incomplete URLs are shown as text without a link. */ }
  }
  if (local.test(value) || /^fact:/i.test(value) || /\.(?:md|markdown|txt|csv|pdf)(?:#.*)?$/i.test(value) || /^[a-z][\w+.-]*:\/\//i.test(value) || /^(?:data|javascript):/i.test(value)) {
    const copy: Record<string, [string, string]> = {
      zh: ['工作区资料', '原始资料保存在作者的工作区。'],
      en: ['Workspace source', 'The source is kept in the author’s workspace.'],
      ja: ['ワークスペースの資料', '元の資料は著者のワークスペースに保存されています。'],
      ko: ['작업 공간 자료', '원본 자료는 작성자의 작업 공간에 보관되어 있습니다.'],
    };
    const [text, hint] = copy[locale.split('-')[0]] || copy.en;
    return { text: publicName || text, hint };
  }
  return { text: publicName || value };
}

export function readerCitationElement(reference: ReaderCitation) {
  if (reference.href) {
    const link = document.createElement('a');
    link.href = reference.href;
    link.textContent = reference.text;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    return link;
  }
  const text = document.createElement('span');
  text.textContent = reference.text;
  if (reference.hint) text.title = reference.hint;
  return text;
}
