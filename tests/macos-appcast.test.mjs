import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import * as fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { signAppcast, verifyAppcast } from '../scripts/macos-appcast.mjs';

// Public interoperability vector 1 from RFC 8032 section 7.1.
const fixtureSeed = Buffer.from('9d61b19deffd5a60ba844af492ec2cc44449c5697b326919703bac031cae7f60', 'hex').toString('base64');
const fixtureKey = Buffer.from('d75a980182b10ab7d54bfed3c964073a0ee172f3daa62325af021a68f707511a', 'hex').toString('base64');

test('the generated Sparkle feed authenticates a matching packaged app and rejects modified downloads', {
  skip: process.platform !== 'darwin',
}, async t => {
  const temp = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-test-appcast-'));
  t.after(() => fs.rm(temp, { recursive: true, force: true }));
  const app = path.join(temp, 'Aimake.app');
  const macOS = path.join(app, 'Contents/MacOS');
  const assets = path.join(temp, 'release');
  const version = '8.0.1';
  await fs.mkdir(macOS, { recursive: true });
  await fs.mkdir(assets);
  const info = {
    CFBundleIdentifier: 'cc.aimake.desktop', CFBundleName: 'Aimake', CFBundlePackageType: 'APPL',
    CFBundleExecutable: 'Aimake', CFBundleVersion: version, CFBundleShortVersionString: version,
    LSMinimumSystemVersion: '14.0',
    SUFeedURL: 'https://github.com/chicogong/aimake-studio/releases/latest/download/appcast.xml',
    SUPublicEDKey: fixtureKey, SURequireSignedFeed: true, SUVerifyUpdateBeforeExtraction: true,
  };
  const plist = path.join(app, 'Contents/Info.plist');
  execFileSync('/usr/bin/plutil', ['-convert', 'xml1', '-o', plist, '-'], { input: JSON.stringify(info) });
  await fs.copyFile('/usr/bin/true', path.join(macOS, 'Aimake'));
  execFileSync('/usr/bin/codesign', ['--force', '--sign', '-', app], { stdio: 'ignore' });
  const archive = path.join(assets, 'Aimake-v' + version + '-macOS-Preview.zip');
  execFileSync('/usr/bin/ditto', ['-c', '-k', '--keepParent', app, archive]);

  await signAppcast(assets, version, fixtureKey, fixtureSeed);
  await verifyAppcast(assets, version, fixtureKey);

  const feedFile = path.join(assets, 'appcast.xml');
  const feed = await fs.readFile(feedFile, 'utf8');
  await fs.writeFile(feedFile, feed.replace('<title>Aimake</title>', '<title>Ximake</title>'));
  await assert.rejects(verifyAppcast(assets, version, fixtureKey), /appcast signature/);
  await fs.writeFile(feedFile, feed);

  const bytes = await fs.readFile(archive);
  bytes[0] ^= 1;
  await fs.writeFile(archive, bytes);
  await assert.rejects(verifyAppcast(assets, version, fixtureKey), /ZIP signature/);
});
