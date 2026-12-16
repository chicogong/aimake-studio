export const MARKET_RESOURCES_MARKUP = `
  <section id="gallery-panel-resources" style="display:none" aria-label="素材与组件">
    <input id="market-resource-search" class="search-input" type="search" placeholder="搜索素材、组件或作者" aria-label="搜索素材、组件或作者">
    <p id="market-resource-target" class="resource-caption"></p>
    <div id="market-resource-list"></div>
    <p id="market-resource-status" class="resource-caption" role="status"></p>
  </section>`;

export const MARKET_RESOURCES_CSS = `
  #gallery-mode-tabs { flex-wrap: wrap; max-width: 100%; }
  .resource-item { display: grid; grid-template-columns: minmax(120px, 32%) 1fr; gap: 18px; align-items: start; padding-block: 16px; border-top: 1px solid var(--border); }
  .resource-item img { display: block; width: 100%; height: auto; aspect-ratio: 3/2; object-fit: cover; border-radius: var(--radius-sm); }
  .resource-item img.component { object-fit: contain; padding: 8px; background: #fafafa; }
  .resource-item h4 { font-size: 17px; line-height: 1.4; margin: 2px 0 5px; }
  .resource-item p, .resource-caption { font-size: 13px; color: var(--ink-secondary); margin: 5px 0 10px; line-height: 1.5; }
  .resource-item small, .resource-item details { color: var(--ink-secondary); font-size: 12px; }
  .resource-item summary { cursor: pointer; width: fit-content; padding-block: 4px; }
  .resource-item a { color: var(--ink); text-underline-offset: 3px; }
  .resource-actions, .resource-links { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; margin-top: 8px; }
  .resource-links { gap: 16px; }
  @media (pointer: coarse) {
    #gallery-mode-tabs .seg-tab, .resource-actions .btn, .resource-item summary, .resource-links a { min-height: var(--touch-size, 44px); }
    .resource-item summary { align-content: center; }
    .resource-links a { display: inline-flex; align-items: center; }
  }
  @media (max-width: 580px) {
    #gallery-mode-tabs { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); width: 100%; }
    #gallery-mode-tabs .seg-tab { justify-content: center; }
    .resource-item { grid-template-columns: 1fr; gap: 10px; }
    .resource-item img { max-height: 180px; }
  }`;

export const MARKET_RESOURCES_SCRIPT = `
  let marketResourceBusy = false;
  function renderMarketResources() {
    const query = $('market-resource-search').value.trim().toLowerCase();
    const items = (state.market.resources || []).filter(item =>
      query.split(/\\s+/).every(word => [item.id, item.title, item.description, item.author, item.license,
        item.kind === 'photo' ? '科技素材 摄影' : '版式组件'].join(' ').toLowerCase().includes(word)));
    const selected = state.deck && state.activeDeckRel;
    $('market-resource-target').textContent = selected
      ? '将插入「' + state.deck.frontmatter.title + '」第 ' + (state.activeSlideIndex + 1) + ' 页之后。'
      : '选择或新建作品后，即可插入已安装的资源。';
    const list = $('market-resource-list');
    if (state.market.resourceLoadFailed) {
      list.innerHTML = '<p class="resource-caption">工作区资源目录读取失败。</p><button type="button" class="btn btn-sm" data-market-retry>重新读取</button>';
      return;
    }
    const expanded = new Set(Array.from(list.querySelectorAll('details[open]')).map(node => node.dataset.notice));
    list.innerHTML = items.map(item => {
      const installed = item.status === 'installed';
      const photo = item.kind === 'photo';
      const kind = photo ? '科技摄影' : '版式组件';
      const action = (name, label, primary, disabled = false) => '<button type="button" class="btn btn-sm' +
        (primary ? ' btn-primary' : ' btn-ghost') + '" data-resource-action="' + name + '"' +
        (disabled || marketResourceBusy ? ' disabled' : '') + '>' + label + '</button>';
      const controls = item.status === 'modified' ? '<p>安装文件有本地变更。移出该文件后即可重新安装。</p>' :
        installed ? action('apply', photo ? '插入摄影页' : '插入流程图', true, !selected) + action('remove', '卸载', false) :
        action('install', '安装到工作区', false);
      return '<article class="resource-item" data-resource-id="' + esc(item.id) + '">' +
        '<img class="' + esc(item.kind) + '" alt="' + esc(item.title + '预览') + '" src="/api/market/resources/preview?id=' + encodeURIComponent(item.id) + '">' +
        '<div><small>' + kind + ' · ' + esc(item.author) + '</small><h4>' + esc(item.title) + '</h4><p>' + esc(item.description) + '</p>' +
        '<details data-notice="' + esc(item.id) + '"' + (expanded.has(item.id) ? ' open' : '') + '><summary>来源与许可 · ' + esc(item.license) +
        '</summary><p>' + esc(item.usage) + '</p><div class="resource-links"><a target="_blank" rel="noopener noreferrer" href="' + esc(item.sourceUrl) +
        '">原始出处</a><a target="_blank" rel="noopener noreferrer" href="' + esc(item.licenseUrl) + '">许可原文</a></div></details>' +
        '<div class="resource-actions">' + controls + '</div></div></article>';
    }).join('') || '<p class="resource-caption">' + (query ? '没有符合条件的资源。' : '正在读取工作区资源…') + '</p>';
  }
  $('market-resource-search').addEventListener('input', renderMarketResources);
  $('market-resource-list').addEventListener('click', async event => {
    const retry = event.target.closest('[data-market-retry]');
    if (retry) {
      retry.disabled = true;
      await refreshWorkspaceAndEcosystem();
      return;
    }
    const button = event.target.closest('[data-resource-action]');
    if (!button || marketResourceBusy) return;
    const row = button.closest('[data-resource-id]');
    const action = button.dataset.resourceAction;
    const id = row.dataset.resourceId;
    const item = state.market.resources.find(entry => entry.id === id);
    const workspaceDir = state.workspaceDir;
    const record = state.editorDraft;
    const slide = state.activeSlideIndex;
    const source = markdownEditor.value;
    const dirty = source !== state.editorInitialContent;
    const status = $('market-resource-status');
    const applying = action === 'apply';
    if (applying && (!record || !state.activeDeckRel || saveSourceButton.disabled)) return;
    marketResourceBusy = true;
    row.querySelectorAll('button').forEach(node => { node.disabled = true; });
    status.textContent = applying ? '正在插入页面…' : action === 'install' ? '正在安装…' : '正在卸载…';
    try {
      const res = await apiJson('/api/market/resources', { method: 'POST', body: JSON.stringify({
        id, action, workspaceDir, ...(applying ? { markdown: source, deckRel: state.activeDeckRel, slide } : {}),
      }) });
      if (state.workspaceDir !== workspaceDir) return;
      if (applying) {
        status.textContent = '';
        if (record !== state.editorDraft || source !== markdownEditor.value) { showToast('稿件已变化，请重新选择资源'); return; }
        await applySourceEdit(record, res.edit, dirty, slide + 1, '已插入「' + item.title + '」');
      } else {
        state.market.resources = res.resources;
        status.textContent = action === 'install' ? '已安装「' + item.title + '」' : '已卸载「' + item.title + '」，已插入的作品保留原样。';
      }
    } catch (err) {
      status.textContent = err.message;
    } finally {
      marketResourceBusy = false;
      if (state.workspaceDir === workspaceDir) {
        renderMarketResources();
        if (!applying && $('drawer-gallery').classList.contains('open')) {
          document.querySelector('[data-resource-id="' + id + '"] button')?.focus({ preventScroll: true });
        }
      }
    }
  });`;
