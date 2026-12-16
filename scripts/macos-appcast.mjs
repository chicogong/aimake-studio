import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { createPublicKey, verify } from 'node:crypto';
import * as fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { ensureSparkle } from './sparkle-tools.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const releases = 'https://github.com/chicogong/aimake-studio/releases';
const feedUrl = releases + '/latest/download/appcast.xml';
const namespace = 'http://www.andymatuschak.org/xml-namespaces/sparkle';
const feedMarker = Buffer.from('<!-- sparkle-signatures:\n');

async function updateArchive(directory, version) {
  const names = await fs.readdir(directory);
  const candidates = [
    'Aimake-v' + version + '-macOS.zip',
    'Aimake-v' + version + '-macOS-Preview.zip',
  ].filter(name => names.includes(name));
  assert.equal(candidates.length, 1, 'The release directory must contain one matching Aimake installer ZIP.');
  return path.join(directory, candidates[0]);
}

// Verify using only the public key in the previously trusted source tree.
export async function verifyAppcast(directory, version, publicKeyString) {
  const archive = await updateArchive(directory, version);
  const feed = await fs.readFile(path.join(directory, 'appcast.xml'));
  const markerAt = feed.lastIndexOf(feedMarker);
  assert.ok(markerAt > 0, 'Missing Sparkle appcast signature.');
  const payload = feed.subarray(0, markerAt);
  const trailer = feed.subarray(markerAt + feedMarker.length).toString('ascii');
  const signature = /^edSignature: ([a-zA-Z0-9+/]{86}==)\nlength: (\d+)\n-->\s*$/.exec(trailer);
  assert.ok(signature && Number(signature[2]) === payload.length, 'Invalid Sparkle appcast signature trailer.');
  const key = createPublicKey({
    format: 'jwk',
    key: { kty: 'OKP', crv: 'Ed25519', x: Buffer.from(publicKeyString, 'base64').toString('base64url') },
  });
  assert.ok(verify(null, payload, key, Buffer.from(signature[1], 'base64')), 'The appcast signature does not match the release public key.');

  const query = expression => execFileSync('/usr/bin/xmllint', ['--nonet', '--xpath', expression, '-'], {
    input: payload, encoding: 'utf8',
  }).trim();
  assert.equal(query('count(/rss/channel/item)'), '1', 'Expected a single full release.');
  const item = '/rss/channel/item';
  const sparkleElement = name => "*[namespace-uri()='" + namespace + "' and local-name()='" + name + "']";
  assert.equal(query('string(' + item + '/' + sparkleElement('version') + ')'), version);
  assert.equal(query('count(' + item + '/enclosure)'), '1');
  const enclosure = item + '/enclosure';
  assert.equal(query('string(' + enclosure + '/@url)'), releases + '/download/v' + version + '/' + path.basename(archive));
  const bytes = await fs.readFile(archive);
  assert.equal(query('string(' + enclosure + '/@length)'), String(bytes.length));
  const zipSignature = query('string(' + enclosure + '/@' + sparkleElement('edSignature') + ')');
  assert.ok(verify(null, bytes, key, Buffer.from(zipSignature, 'base64')), 'The packaged ZIP signature does not match the release public key.');

  const plist = execFileSync('/usr/bin/unzip', ['-p', archive, 'Aimake.app/Contents/Info.plist']);
  const info = JSON.parse(execFileSync('/usr/bin/plutil', ['-convert', 'json', '-o', '-', '-'], { input: plist, encoding: 'utf8' }));
  assert.equal(info.CFBundleIdentifier, 'cc.aimake.desktop');
  assert.equal(info.CFBundleVersion, version);
  assert.equal(info.CFBundleShortVersionString, version);
  assert.equal(info.SUFeedURL, feedUrl);
  assert.equal(info.SUPublicEDKey, publicKeyString);
  assert.equal(info.SURequireSignedFeed, true);
  assert.equal(info.SUVerifyUpdateBeforeExtraction, true);
}

export async function signAppcast(directory, version, publicKey, privateKey, account) {
  assert.ok(privateKey || account, 'Configure SPARKLE_ED_PRIVATE_KEY or supply a signing keychain account.');
  const sdk = await ensureSparkle();
  const zip = await updateArchive(directory, version);
  // generate_appcast scans every archive in a directory. Give it only the final desktop ZIP.
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-appcast-'));
  try {
    await fs.copyFile(zip, path.join(tmp, path.basename(zip)));
    const args = privateKey ? ['--ed-key-file', '-'] : ['--account', account];
    const child = spawnSync(path.join(sdk, 'bin', 'generate_appcast'), [
      ...args, '--maximum-deltas', '0', '--download-url-prefix', releases + '/download/v' + version + '/', tmp,
    ], { input: privateKey ? privateKey.trim() + '\n' : undefined, encoding: 'utf8' });
    if (child.error) throw child.error;
    // The upstream CLI can include malformed key material in diagnostics.
    assert.equal(child.status, 0, 'Sparkle could not generate the signed appcast. Check the signing key and installer.');
    await verifyAppcast(tmp, version, publicKey);
    await fs.copyFile(path.join(tmp, 'appcast.xml'), path.join(directory, 'appcast.xml'));
  } finally {
    await fs.rm(tmp, { recursive: true, force: true });
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const { values } = parseArgs({ options: {
    assets: { type: 'string', default: 'dist-exports/release' },
    verify: { type: 'boolean' },
    account: { type: 'string' },
  } });
  const secret = process.env.SPARKLE_ED_PRIVATE_KEY;
  delete process.env.SPARKLE_ED_PRIVATE_KEY;
  const directory = path.resolve(values.assets);
  const { version } = JSON.parse(await fs.readFile(path.join(root, 'package.json'), 'utf8'));
  const publicKey = (await fs.readFile(path.join(root, 'desktop/macos/sparkle-public-key.txt'), 'utf8')).trim();
  if (values.verify) await verifyAppcast(directory, version, publicKey);
  else await signAppcast(directory, version, publicKey, secret, values.account);
  console.log('Verified Sparkle feed and installer for Aimake ' + version);
}
