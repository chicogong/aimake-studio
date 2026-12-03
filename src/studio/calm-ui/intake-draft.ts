export const INTAKE_DRAFT_SCRIPT = String.raw`
  const intakeFields = {
    title: $('intake-title'),
    sourceUrl: $('intake-source-url'),
    content: $('intake-content'),
  };

  function restoreIntakeForm(saved) {
    const record = restoreLocalDraft(saved, '', '', 'intake');
    state.intakeDraft = record;
    let values;
    try { values = JSON.parse(record.value || 'null'); } catch (_) {}
    for (const [name, field] of Object.entries(intakeFields)) {
      field.value = typeof values?.[name] === 'string' ? values[name] : '';
    }
    $('intake-draft-status').textContent = values ? '已恢复素材草稿' : '';
    if (record.value !== record.diskValue) void flushMarkdownDraft(record);
  }

  function rememberIntakeForm() {
    const record = state.intakeDraft;
    if (!record) return;
    const values = Object.fromEntries(Object.entries(intakeFields).map(([name, field]) => [name, field.value]));
    record.value = Object.values(values).some(Boolean) ? JSON.stringify(values) : null;
    mirrorMarkdownDraft(record);
    $('intake-draft-status').textContent = '正在保存素材草稿…';
    clearTimeout(record.timer);
    record.timer = setTimeout(() => flushMarkdownDraft(record), 200);
  }
  for (const field of Object.values(intakeFields)) field.addEventListener('input', rememberIntakeForm);

  $('btn-submit-intake').addEventListener('click', async event => {
    const record = state.intakeDraft;
    const button = event.currentTarget;
    const title = intakeFields.title.value;
    const sourceUrl = intakeFields.sourceUrl.value;
    const content = intakeFields.content.value.trim();
    if (!content) { showToast('请先输入或粘贴素材内容'); return; }
    if (!record || button.disabled || workspaceTransition) return;

    button.disabled = true;
    for (const field of Object.values(intakeFields)) field.readOnly = true;
    try {
      await flushMarkdownDraft(record);
      const result = await apiJson('/api/workspace/source/ingest', {
        method: 'POST',
        body: JSON.stringify({
          workspaceDir: record.workspaceDir, title, sourceUrl, content, draftVersion: record.version,
        }),
      });
      if (record !== state.intakeDraft) return;
      try { sessionStorage.removeItem(record.key); } catch (_) {}
      markdownDrafts.delete(record.key);
      restoreIntakeForm(result.remainingDraft);
      await refreshWorkspaceAndEcosystem();
      showToast('素材已存入 sources/ 并建立知识库索引');
    } catch (err) {
      showToast('采集素材失败：' + err.message);
    } finally {
      button.disabled = false;
      for (const field of Object.values(intakeFields)) field.readOnly = false;
    }
  });
`;
