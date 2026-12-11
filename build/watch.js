import { watch } from 'node:fs';
import { spawn } from 'node:child_process';

if (process.argv.length > 2) throw new Error('Unexpected watch arguments');

let building = false;
let queued = false;
let timer;
function build()
{
    if (building) { queued = true; return; }
    building = true;
    const child = spawn(process.execPath, ['build/build.js', 'local-test'], { stdio: 'inherit' });
    child.on('error', (error) => { console.error(error.message); building = false; });
    child.on('exit', (code) => {
        if (code) console.error('Local build failed:', code);
        building = false;
        if (queued) { queued = false; build(); }
    });
}
for (const directory of ['src', 'build', 'locales'])
    watch(directory, { recursive: true }, () => { clearTimeout(timer); timer = setTimeout(build, 150); });
build();
