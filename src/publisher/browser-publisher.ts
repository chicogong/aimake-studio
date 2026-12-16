import http from 'node:http';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import type { PlatformPublishResult, PublishOptions } from './types.js';

export const editorUrls = {
  xiaohongshu: 'https://creator.xiaohongshu.com/',
  wechat: 'https://mp.weixin.qq.com/',
  zhihu: 'https://zhuanlan.zhihu.com/write',
  juejin: 'https://juejin.cn/editor/drafts/new',
};

export async function checkLocalChromeDebugPort(port = 9222): Promise<boolean> {
  return new Promise((resolve) => {
    const req = http.get(`http://127.0.0.1:${port}/json/version`, { timeout: 1200 }, (res) => {
      res.resume();
      resolve(res.statusCode === 200);
    });
    req.on('error', () => resolve(false));
    req.on('timeout', () => {
      req.destroy();
      resolve(false);
    });
  });
}

/** Opens the editor and fills only the controls available in the user's session. */
export async function attemptBrowserPublish(
  platform: Exclude<keyof typeof editorUrls, 'xiaohongshu'>,
  title: string,
  content: string,
  options: PublishOptions = {}
): Promise<PlatformPublishResult> {
  const port = options.chromePort || 9222;
  const editorUrl = editorUrls[platform];
  if (!(await checkLocalChromeDebugPort(port))) {
    if (platform === 'wechat' && process.platform === 'darwin') {
      try {
        await promisify(execFile)('/usr/bin/open', [editorUrl]);
        return { platform, status: 'editor_opened', editorUrl, message: '微信后台已打开，可将 wechat.html 的正文粘贴到编辑器。' };
      } catch {
        // The formatted file remains available when the browser cannot open.
      }
    }
    return { platform, status: 'packaged', message: '渠道稿已就绪，可从交付目录打开。' };
  }

  try {
    const { chromium } = await import('playwright');
    const browser = await chromium.connectOverCDP(`http://127.0.0.1:${port}`, { timeout: 5000 });
    try {
      const context = browser.contexts()[0] || await browser.newContext();
      const page = await context.newPage();
      await page.goto(editorUrl, { waitUntil: 'domcontentloaded', timeout: 15000 });
      const opened: PlatformPublishResult = {
        platform, status: 'editor_opened', editorUrl,
        message: '编辑入口已打开。请在平台内核对内容并完成保存或发布。',
      };
      if (platform === 'wechat' || new URL(page.url()).origin !== new URL(editorUrl).origin) return opened;

      const titleSelector = platform === 'zhihu'
        ? 'textarea.WriteIndex-titleInput, textarea[placeholder*="标题"]'
        : 'input.title-input, textarea.title-input, input[placeholder*="输入文章标题"]';
      const titleField = page.locator(titleSelector).first();
      if (await titleField.isVisible()) await titleField.fill(title);
      if (platform === 'juejin') {
        await page.evaluate((text) => {
          const editor = document.querySelector('.CodeMirror') as (Element & {
            CodeMirror?: { setValue(value: string): void };
          }) | null;
          editor?.CodeMirror?.setValue(text);
        }, content);
      }
      return opened;
    } finally {
      // For a CDP-attached browser Playwright disconnects the transport; the user's tab stays open.
      await browser.close();
    }
  } catch {
    return { platform, status: 'packaged', message: '浏览器交付未完成，渠道稿已保存在本地。' };
  }
}
