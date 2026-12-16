import manifest from '../package.json' with { type: 'json' };

export const releaseVersion = manifest.version;
