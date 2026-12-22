// Mixes narration (placed at the recorded scene starts) with a very quiet generated pad,
// and writes the final MP4 plus an SRT from the recorded caption timing.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

export function mux({ work, finalOut, voiceDir, vdur }) {
  const { T0, first, marks, caps } = JSON.parse(fs.readFileSync(path.join(work, 'marks.json'), 'utf8'));
  const silent = path.join(work, 'silent.mp4');

  const inputs = [];
  const filt = [];
  marks.forEach((m, i) => {
    inputs.push('-i', path.join(voiceDir, `${m.id}.wav`));
    const ms = Math.max(0, Math.round((T0 + m.start - first) * 1000));
    filt.push(`[${i + 1}:a]aresample=48000,aformat=channel_layouts=mono,adelay=${ms}:all=1[v${i}]`);
  });
  const vlabels = marks.map((_, i) => `[v${i}]`).join('');
  filt.push(`${vlabels}amix=inputs=${marks.length}:normalize=0:dropout_transition=0,loudnorm=I=-16:TP=-1.5:LRA=7,apad=whole_dur=${vdur.toFixed(2)},atrim=0:${vdur.toFixed(2)},pan=stereo|c0=c0|c1=c0[voice]`);
  const padIdx = marks.length + 1;
  inputs.push('-f', 'lavfi', '-t', vdur.toFixed(2), '-i', 'sine=f=196:sample_rate=48000', '-f', 'lavfi', '-t', vdur.toFixed(2), '-i', 'sine=f=247:sample_rate=48000', '-f', 'lavfi', '-t', vdur.toFixed(2), '-i', 'sine=f=294:sample_rate=48000');
  filt.push(`[${padIdx}:a][${padIdx + 1}:a][${padIdx + 2}:a]amix=inputs=3:normalize=0,tremolo=f=0.18:d=0.5,lowpass=f=700,volume=0.035,afade=t=in:st=0:d=3,afade=t=out:st=${(vdur - 3).toFixed(2)}:d=3,aformat=channel_layouts=stereo[pad]`);
  filt.push('[voice][pad]amix=inputs=2:normalize=0[aout]');
  fs.mkdirSync(path.dirname(finalOut), { recursive: true });
  const r = spawnSync('ffmpeg', ['-loglevel', 'error', '-y', '-i', silent, ...inputs, '-filter_complex', filt.join(';'), '-map', '0:v', '-map', '[aout]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-shortest', finalOut], { stdio: 'inherit' });
  if (r.status !== 0) throw new Error('ffmpeg mux failed');

  // ---------- captions (SRT) from the same timing ----------
  const ts = (s) => { const t = Math.max(0, s); const h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), sec = Math.floor(t % 60), ms = Math.round((t % 1) * 1000); return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')},${String(ms).padStart(3, '0')}`; };
  const off = T0 - first;
  fs.writeFileSync(finalOut.replace(/\.mp4$/, '.srt'), caps.map((c, i) => `${i + 1}\n${ts(c.s + off)} --> ${ts(c.e + off)}\n${c.text}\n`).join('\n'));
  console.log(`final: ${finalOut} (${vdur.toFixed(1)}s)`);
}
