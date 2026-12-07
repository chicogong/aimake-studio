export const EXPORT_SOURCE_SCRIPT = String.raw`
  let editPreviewSource;

  function mountExportSource(stage, rel) {
    const workspace = state.workspaceDir, epoch = workspaceEpoch;
    const panel = document.createElement('div');
    panel.className = 'export-source-panel';
    panel.innerHTML = '<p class="export-source-status" role="status">正在查找原稿…</p>' +
      '<div class="export-source-actions"></div>';
    stage.appendChild(panel);
    const status = panel.firstElementChild, actions = panel.lastElementChild;
    const current = () => panel.isConnected && epoch === workspaceEpoch && workspace === state.workspaceDir;
    let deckRel = null, busy = false;
    const button = (label, fn) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'btn btn-sm'; b.textContent = label;
      b.addEventListener('click', fn); actions.append(b);
      return b;
    };
    const decks = () => state.workspace?.decks || [];
    async function edit(relToOpen, associate) {
      if (!current() || busy) return;
      busy = true;
      try {
        if (associate) {
          await apiJson('/api/media/source', {method:'POST', body:JSON.stringify({workspaceDir:workspace, rel, deckRel:relToOpen})});
          if (!current()) return;
          deckRel = relToOpen;
          showLinked();
        }
        if (!$('drawer-export').classList.contains('open')) return;
        if (state.activeDeckRel !== relToOpen && !await selectLibraryDeck(relToOpen)) return;
        if (current() && state.activeDeckRel === relToOpen && $('drawer-export').classList.contains('open')) openActiveManuscript();
      } catch (error) {
        if (current()) status.textContent = '无法打开原稿：' + error.message;
      } finally { busy = false; }
    }
    function choose(focus) {
      actions.replaceChildren();
      const options = decks();
      status.textContent = options.length ? '选择这份成品对应的原稿。' : '工作区还没有可关联的创作原稿。';
      if (!options.length) { if (focus) panel.scrollIntoView({block:'center'}); return; }
      const select = document.createElement('select');
      select.className = 'search-input'; select.setAttribute('aria-label', '成品对应的原稿');
      select.add(new Option('选择原稿…', ''));
      for (const d of options) select.add(new Option((d.title || d.rel) + ' · ' + d.rel, d.rel));
      actions.append(select);
      const confirm = button('关联并编辑', () => edit(select.value, true));
      confirm.disabled = true;
      select.addEventListener('change', () => {confirm.disabled = !select.value});
      if (focus) select.focus();
    }
    function showLinked() {
      const source = decks().find(d => d.rel === deckRel);
      status.textContent = '关联原稿 · ' + (source?.title || deckRel);
      status.title = deckRel;
      actions.replaceChildren();
      button('编辑原稿', () => edit(deckRel, false));
      button('更换关联', () => choose(true));
    }
    async function load() {
      const data = await apiJson('/api/media/source?' + new URLSearchParams({workspace,rel}));
      if (!current()) return;
      deckRel = data.deckRel;
      if (deckRel) showLinked(); else choose(false);
    }
    const ready = load().catch(error => {
      if (current()) { status.textContent = '无法读取原稿关联：' + error.message; button('选择原稿', () => choose(true)); }
    });
    editPreviewSource = async () => {
      await ready;
      if (!current()) return;
      const picker = actions.querySelector('select');
      if (picker) picker.focus();
      else if (deckRel) await edit(deckRel, false);
      else choose(true);
    };
  }
`;
