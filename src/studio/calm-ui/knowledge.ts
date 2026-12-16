import { knowledgeNoteTemplates } from '../../wiki/note-templates.js';

export const KNOWLEDGE_READER_SCRIPT = `
  let sourcePreviewRequest = 0;
  const sourceTrail = [];
  let previewLine = 0;

  function resetSourcePreview() {
    sourcePreviewRequest++;
    hideNoteEditor();
    $('new-wiki-note').hidden = true;
    $('btn-new-wiki-note').setAttribute('aria-expanded', 'false');
    sourceTrail.length = 0;
    previewLine = 0;
    $('btn-source-back').hidden = true;
    $('source-citation-excerpt').hidden = true;
    state.previewSourceRel = '';
    $('source-reader-path').textContent = '';
    $('source-reader-content').textContent = '从左侧选择 Markdown 或文本资料。';
    $('wiki-inspection').open = false;
  }

  let editingNote;
  const editsByNote = new Map();
  function hideNoteEditor() {
    if (editingNote && $('edit-note-body').value !== editingNote.markdown) {
      editsByNote.set(editingNote.key, { ...editingNote, draft: $('edit-note-body').value });
    }
    editingNote = undefined;
    $('edit-wiki-note').hidden = true;
    $('source-reader-content').hidden = false;
    $('btn-edit-note').hidden = true;
  }
  async function showSourcePreview(rel, line = 0) {
    hideNoteEditor();
    previewLine = line;
    $('source-citation-excerpt').hidden = true;
    $('btn-source-back').hidden = !sourceTrail.length;
    const request = ++sourcePreviewRequest;
    state.previewSourceRel = rel;
    document.querySelectorAll('[data-source-rel]').forEach((item) => {
      item.setAttribute('aria-current', String(item.dataset.sourceRel === rel));
    });
    const reader = $('source-reader-content');
    $('source-reader-path').textContent = rel;
    if (!/\.(md|txt)$/i.test(rel)) {
      reader.textContent = '这里可以预览 Markdown 和纯文本。';
      return;
    }
    reader.textContent = '正在读取资料…';
    try {
      const res = await apiJson('/api/workspace/source/preview?rel=' + encodeURIComponent(rel) + (line ? '&line=' + line : ''));
      if (request !== sourcePreviewRequest) return;
      reader.innerHTML = res.html;
      $('btn-edit-note').hidden = !res.editable;
      if (line) {
        const excerpt = $('source-citation-excerpt');
        excerpt.textContent = res.excerpt === undefined ? '原文已变更，找不到第 ' + line + ' 行。' : '原文第 ' + line + ' 行 · ' + res.excerpt;
        excerpt.hidden = false;
      }
    } catch (err) {
      if (request === sourcePreviewRequest) reader.textContent = '读取资料失败：' + err.message;
    }
  }

  $('btn-source-back').addEventListener('click', () => {
    const previous = sourceTrail.pop();
    if (previous) showSourcePreview(previous.rel, previous.line);
  });
  $('btn-edit-note').addEventListener('click', async () => {
    const workspace = state.workspaceDir;
    const rel = state.previewSourceRel;
    const key = JSON.stringify([workspace, rel]);
    try {
      const result = editsByNote.get(key) || await apiJson('/api/workspace/source/preview?edit=1&rel=' + encodeURIComponent(rel));
      if (workspace !== state.workspaceDir || rel !== state.previewSourceRel || !result.baseHash) return;
      editingNote = { ...result, workspace, rel, key };
      $('edit-note-body').value = result.draft ?? result.markdown;
      $('edit-note-status').textContent = '';
      $('source-reader-content').hidden = true;
      $('btn-edit-note').hidden = true;
      $('edit-wiki-note').hidden = false;
      $('edit-note-body').focus();
    } catch (error) { showToast(error.message); }
  });
  $('btn-cancel-note-edit').addEventListener('click', () => {
    if (!editingNote) return;
    editsByNote.delete(editingNote.key);
    editingNote = undefined;
    showSourcePreview(state.previewSourceRel, previewLine).then(() => $('btn-edit-note').focus());
  });
  $('edit-wiki-note').addEventListener('submit', async (event) => {
    event.preventDefault();
    const note = editingNote;
    const button = event.submitter;
    if (!note || !button || button.disabled) return;
    button.disabled = true;
    try {
      await apiJson('/api/workspace/wiki/note', { method: 'PUT', body: JSON.stringify({
        workspaceDir: note.workspace, rel: note.rel, baseHash: note.baseHash, markdown: $('edit-note-body').value
      })});
      editsByNote.delete(note.key);
      if (editingNote !== note) return;
      editingNote = undefined;
      await showSourcePreview(note.rel);
      $('btn-edit-note').focus();
      showToast('已保存笔记');
    } catch (error) {
      if (editingNote === note) $('edit-note-status').textContent = error.message;
    } finally { button.disabled = false; }
  });
  const noteTemplates = ${JSON.stringify(knowledgeNoteTemplates)};
  const noteType = $('wiki-note-type');
  const noteBody = $('wiki-note-body');
  const noteForm = $('new-wiki-note');
  const noteDrafts = new Map();
  let noteWorkspace = '';
  let previousTemplate = '';
  for (const template of noteTemplates) noteType.add(new Option(template.title, template.id));

  function selectNoteTemplate() {
    if (previousTemplate) noteDrafts.set(previousTemplate, noteBody.value);
    const template = noteTemplates.find(item => item.id === noteType.value);
    previousTemplate = template.id;
    noteBody.value = noteDrafts.get(template.id) ?? template.body;
    $('wiki-note-purpose').textContent = template.purpose;
  }
  function toggleNoteForm(visible) {
    noteForm.hidden = !visible;
    $('btn-new-wiki-note').setAttribute('aria-expanded', String(visible));
    if (visible) {
      if (noteWorkspace !== state.workspaceDir) {
        noteDrafts.clear();
        previousTemplate = '';
        noteType.selectedIndex = 0;
        $('wiki-note-title').value = '';
        $('wiki-note-status').textContent = '';
        noteWorkspace = state.workspaceDir;
        selectNoteTemplate();
      }
      $('wiki-note-title').focus();
    } else {
      $('btn-new-wiki-note').focus();
    }
  }
  $('btn-new-wiki-note').addEventListener('click', () => toggleNoteForm(noteForm.hidden));
  $('btn-hide-note').addEventListener('click', () => toggleNoteForm(false));
  noteType.addEventListener('change', selectNoteTemplate);
  noteForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const submit = noteForm.querySelector('button[type=submit]');
    if (submit.disabled) return;
    submit.disabled = true;
    const workspace = noteWorkspace;
    $('wiki-note-status').textContent = '正在创建…';
    try {
      const result = await apiJson('/api/workspace/wiki/note', { method: 'POST', body: JSON.stringify({
        workspaceDir: workspace, template: noteType.value, title: $('wiki-note-title').value, markdown: noteBody.value
      })});
      if (workspace !== state.workspaceDir) return;
      await refreshWorkspaceFiles();
      if (workspace !== state.workspaceDir) return;
      noteWorkspace = '';
      toggleNoteForm(false);
      sourceTrail.length = 0;
      await showSourcePreview(result.rel);
      showToast('已创建笔记并加入知识索引');
    } catch (error) {
      if (workspace === state.workspaceDir) $('wiki-note-status').textContent = error.message;
    } finally { submit.disabled = false; }
  });
  $('btn-organize-wiki').addEventListener('click', () => {
    openAiLauncher({ goal: wikiOrganizationGoal });
  });
`;
