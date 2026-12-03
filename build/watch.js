import { watch } from 'node:fs';
import { spawn } from 'node:child_process';

import { selectEdition } from './site-edition.js';

if (process.argv.length > 3) throw new Error('Unexpected watch arguments');
const edition = selectEdition('local-test', process.argv[2]);

let building = false;
let queued = false;
let timer;
function build()
{
    if (building) { queued = true; return; }
    building = true;
    const child = spawn(process.execPath, ['build/build.js', 'local-test', edition], { stdio: 'inherit' });
    child.on('error', (error) => { console.error(error.message); building = false; });
    child.on('exit', (code) => {
        if (code) console.error('Local build failed:', code);
        building = false;
        if (queued) { queued = false; build(); }
    });
}
for (const directory of ['src', 'build'])
    watch(directory, { recursive: true }, () => { clearTimeout(timer); timer = setTimeout(build, 150); });
build();
