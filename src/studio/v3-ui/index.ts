import { V3_STUDIO_STYLES } from './styles.js';
import { V3_STUDIO_EXTRA_CSS, V3_STUDIO_BODY_HTML } from './shell.js';
import { V3_SCRIPT_CORE } from './scripts/core.js';
import { V3_SCRIPT_LIBRARY_STUDIO } from './scripts/library-studio.js';
import { V3_SCRIPT_WORKS } from './scripts/works.js';
import { V3_SCRIPT_CALENDAR_INSIGHTS } from './scripts/calendar-insights.js';
import { V3_SCRIPT_SOURCES_EDITOR } from './scripts/sources-editor.js';
import { V3_SCRIPT_HANDOFF_CHANNELS } from './scripts/handoff-channels.js';
import { V3_SCRIPT_OVERVIEW } from './scripts/overview.js';
import { V3_SCRIPT_BOOTSTRAP } from './scripts/bootstrap.js';

const V3_CLIENT_SCRIPT = [
  V3_SCRIPT_CORE,
  V3_SCRIPT_LIBRARY_STUDIO,
  V3_SCRIPT_WORKS,
  V3_SCRIPT_CALENDAR_INSIGHTS,
  V3_SCRIPT_SOURCES_EDITOR,
  V3_SCRIPT_HANDOFF_CHANNELS,
  V3_SCRIPT_OVERVIEW,
  V3_SCRIPT_BOOTSTRAP,
].join('\n');

export function renderV3StudioHtml(): string {
  return `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Aimake Studio · 爱创工坊</title>
  <style>${V3_STUDIO_STYLES}
${V3_STUDIO_EXTRA_CSS}
</style>
</head>
${V3_STUDIO_BODY_HTML}
<script>
${V3_CLIENT_SCRIPT}
</script>
</body>
</html>`;
}
