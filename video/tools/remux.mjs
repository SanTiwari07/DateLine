// Re-mix audio and captions for an already recorded work directory (no re-recording).
// Usage: node remux.mjs <workdir> <final.mp4>
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { mux } from './mux.mjs';
const here = path.dirname(fileURLToPath(import.meta.url));
const work = path.resolve(process.argv[2]);
const finalOut = path.resolve(process.argv[3]);
const silent = path.join(work, 'silent.mp4');
const vdur = parseFloat(spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', silent], { encoding: 'utf8' }).stdout);
mux({ work, finalOut, voiceDir: path.join(here, '..', 'out', 'voice'), vdur });
