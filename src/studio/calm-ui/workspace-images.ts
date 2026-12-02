export const WORKSPACE_IMAGES_MARKUP = `
  <section id="polish-panel-images" style="display:none" aria-label="图片素材">
    <label class="field-label" for="workspace-image-picker">工作区图片</label>
    <select class="search-input" id="workspace-image-picker"></select>
    <p id="workspace-images-empty" class="nav-empty" hidden>暂无图片。在原稿中引用 JPEG、PNG 或 WebP，或把图片放进工作区的 assets 或 sources 文件夹。</p>
    <div id="workspace-image-detail" hidden>
      <figure class="workspace-image-figure"><img id="workspace-image-preview" alt="" />
        <figcaption><strong id="workspace-image-title"></strong><span id="workspace-image-credit"></span></figcaption>
      </figure>
      <div class="workspace-image-tools">
        <a id="workspace-image-origin" target="_blank" rel="noopener noreferrer" hidden>查看原始图片</a>
        <button type="button" class="btn btn-ghost btn-sm" id="workspace-image-notes" hidden>阅读制作与来源记录</button>
      </div>
      <p id="workspace-image-target"></p>
      <div class="workspace-image-tools">
        <button class="btn btn-primary btn-sm" id="workspace-image-use-cover">用于封面</button>
        <button class="btn btn-sm" id="workspace-image-use-page" hidden></button>
      </div>
      <p id="workspace-image-status" role="status"></p>
    </div>
  </section>`;

export const WORKSPACE_IMAGES_CSS = `
  #polish-panel-images { max-width: 700px; margin-inline: auto; }
  #polish-panel-images [hidden] { display: none; }
  #workspace-image-picker { max-width: 100%; }
  .workspace-image-figure { margin: 16px 0 6px; }
  .workspace-image-figure img { display: block; max-width: 100%; width: auto; max-height: min(39vh, 360px); object-fit: contain; }
  .workspace-image-figure figcaption { display: grid; gap: 3px; margin-top: 10px; }
  .workspace-image-figure span, #workspace-image-target, #workspace-image-status { color: var(--ink-secondary); font-size: 12px; }
  .workspace-image-tools { display: flex; flex-wrap: wrap; align-items: center; gap: var(--space-2); }
  .workspace-image-tools a { color: var(--ink); text-underline-offset: 2px; font-size: 12px; }
  .workspace-image-thumb { height: 29px; width: 35px; flex: none; object-fit: cover; border-radius: 3px; }
`;

export const WORKSPACE_IMAGES_SCRIPT = `
  let selectedImageRel = '';
  function workspaceImageUrl(image) {
    const params = new URLSearchParams({ workspace: state.workspaceDir, rel: image.rel });
    if (image.referencedBy?.length) params.set('owner', image.referencedBy[0].rel);
    return '/api/workspace/image?' + params;
  }
  function imageSidebarRows(images) {
    return images.map(image =>
      '<button class="nav-item" data-workspace-image="' + esc(image.rel) + '" title="' + esc(image.rel) + '">' +
      '<img class="workspace-image-thumb" loading="lazy" alt="" src="' + esc(workspaceImageUrl(image)) + '">' +
      '<span class="nav-item-main"><span class="nav-item-title">' + esc(image.title) + '</span>' +
      '<span class="nav-item-sub">' + esc(image.credit ? image.kind + ' · ' + image.credit : image.rel) + '</span></span></button>'
    ).join('');
  }
  function currentWorkspaceImage() {
    return (state.workspace?.images || []).find(image => image.rel === selectedImageRel);
  }
  function renderWorkspaceImage() {
    const images = state.workspace?.images || [];
    if (!currentWorkspaceImage()) selectedImageRel = images[0]?.rel || '';
    const selected = currentWorkspaceImage();
    const picker = $('workspace-image-picker');
    picker.replaceChildren(...images.map(image => new Option(image.title + ' · ' + image.rel, image.rel)));
    picker.value = selectedImageRel;
    picker.disabled = !selected;
    $('workspace-images-empty').hidden = Boolean(selected);
    $('workspace-image-detail').hidden = !selected;
    $('workspace-image-status').textContent = '';
    if (!selected) return;
    $('workspace-image-preview').alt = selected.title;
    $('workspace-image-preview').src = workspaceImageUrl(selected);
    $('workspace-image-title').textContent = selected.title;
    const ownerTitles = selected.referencedBy?.map(deck => deck.title + '（' + deck.rel + '）').join('、');
    $('workspace-image-credit').textContent = [selected.kind, selected.credit, ownerTitles && '引用原稿：' + ownerTitles].filter(Boolean).join(' · ');
    const link = $('workspace-image-origin');
    link.hidden = !selected.sourceUrl;
    if (selected.sourceUrl) link.href = selected.sourceUrl;
    else link.removeAttribute('href');
    $('workspace-image-notes').hidden = !selected.noteRel;
    const title = state.deck?.frontmatter?.title;
    $('workspace-image-target').textContent = title ? '当前作品 · ' + title : '在作品集中打开或新建稿件后即可使用这张图。';
    $('workspace-image-use-cover').disabled = !state.deck;
    $('workspace-image-use-page').hidden = !state.deck || state.activeSlideIndex === 0;
    $('workspace-image-use-page').textContent = '用于第 ' + (state.activeSlideIndex + 1) + ' 页';
  }
  $('workspace-image-preview').addEventListener('error', () => {
    $('workspace-image-status').textContent = '无法读取图片，请检查原文件和读取权限。';
  });
  $('workspace-image-picker').addEventListener('change', event => {
    selectedImageRel = event.target.value;
    renderWorkspaceImage();
  });
  $('workspace-image-notes').addEventListener('click', () => {
    const note = currentWorkspaceImage()?.noteRel;
    if (!note) return;
    openPolishTab('wiki');
    showSourcePreview(note);
  });
  async function useWorkspaceImage(index) {
    const image = currentWorkspaceImage();
    const record = state.editorDraft;
    if (!image || !record || !state.activeDeckRel || saveSourceButton.disabled) return;
    const source = markdownEditor.value;
    const dirty = source !== state.editorInitialContent;
    const query = new URLSearchParams({ workspace: state.workspaceDir, deck: state.activeDeckRel, asset: image.rel });
    if (image.referencedBy?.length) query.set('owner', image.referencedBy[0].rel);
    const cover = $('workspace-image-use-cover');
    const page = $('workspace-image-use-page');
    cover.disabled = page.disabled = true;
    $('workspace-image-status').textContent = '正在放入图片…';
    try {
      const result = await apiJson('/api/deck/cover-image?' + query, { method: 'POST', body: JSON.stringify({
        markdown: source, slide: index, alt: [image.title, image.credit ? image.kind : '', image.credit].filter(Boolean).join(' · '),
      }) });
      if (record !== state.editorDraft || source !== markdownEditor.value || image.rel !== selectedImageRel) {
        showToast('稿件或图片已变化，请重新选择');
        return;
      }
      await applySourceEdit(record, result.edit, dirty, index, '已将图片用于「' + state.deck.frontmatter.title + '」第 ' + (index + 1) + ' 页');
    } catch (err) {
      $('workspace-image-status').textContent = err.message;
    } finally {
      cover.disabled = page.disabled = !state.deck;
    }
  }
  $('workspace-image-use-cover').addEventListener('click', () => useWorkspaceImage(0));
  $('workspace-image-use-page').addEventListener('click', () => useWorkspaceImage(state.activeSlideIndex));
`;
