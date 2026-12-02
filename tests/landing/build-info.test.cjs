const assert = require('node:assert/strict');
const { collectBuildInfo } = require('../../scripts/generate-build-info.cjs');

const revision = 'a'.repeat(40);
function fixture(tags, distances, shallow = 'false')
{
    return args =>
    {
        if (args[0] === 'rev-parse' && args[1] === '--verify') return revision;
        if (args[0] === 'rev-parse' && args[1] === '--is-shallow-repository') return shallow;
        if (args[0] === 'tag') return tags.join('\n');
        if (args[0] === 'rev-list') return String(distances[args[2].split('..')[0].replace('refs/tags/', '')]);
        throw new Error('Unexpected Git query');
    };
}
assert.deepEqual(collectBuildInfo(fixture([], {})), { revision, tag: null, distance: null });
assert.deepEqual(collectBuildInfo(fixture(['v1.0.0', 'v2.0.0', 'v9.0.0-rc'], { 'v1.0.0': 3, 'v2.0.0': 3 })), { revision, tag: 'v2.0.0', distance: 3 });
assert.throws(() => collectBuildInfo(fixture([], {}, 'true')), /Complete Git history/);
assert.throws(() => collectBuildInfo(fixture(['v1.0.0'], { 'v1.0.0': 'bad' })), /Invalid Git commit distance/);
console.log('Build identity checks passed');
