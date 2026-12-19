import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import assert from 'node:assert/strict';

const seconds = stamp => Number(stamp.split(':')[0]) * 60 + Number(stamp.split(':')[1]);
const stamp = t => new Date(Math.round(t * 1000)).toISOString().slice(11,23).replace('.', ',');
const script = readFileSync('docs/submission/DEMO_SCRIPT.md','utf8');
export const scenes = [...script.matchAll(/^## (\d+:\d+)–(\d+:\d+) · (.+)\r?\n[\s\S]*?\*\*Narration\.\*\* “(.+)”/gm)]
  .map(([,start,end,title,text]) => ({ start:seconds(start),end:seconds(end),title,text }));
assert.equal(scenes.length, 9);
scenes.forEach((s,i) => assert.equal(s.start, scenes[i-1]?.end ?? 0));
export const duration = scenes.at(-1).end;
assert.equal(duration,270);

function splitCaption(text) {
  if (text.length <= 88) return [text];
  const mid = text.length / 2;
  const cuts = [...text.matchAll(/ /g)].map(m => m.index);
  const score = i => Math.abs(mid-i) - (text[i-1] === ',' ? 15 : 0);
  const cut = cuts.sort((a,b) => score(a)-score(b))[0];
  assert(cut, 'Caption word exceeds the line limit');
  return [...splitCaption(text.slice(0,cut)), ...splitCaption(text.slice(cut+1))];
}

export function narrate(dir) {
  const save = (file,data) => writeFileSync(join(dir,file),data);
  save('narration.txt',scenes.map(s => stamp(s.start).slice(0,8)+'  '+s.title+'\n'+s.text).join('\n\n'));
  const groups = scenes.map((s,i) => s.text.split(/(?<=[.?!]) /).flatMap(splitCaption)
    .map((text,j) => ({text,file:'line-'+i+'-'+j+'.wav', rate:0})));
  const speech = process.platform === 'win32' && !process.env.CAPTIONS_ONLY;
  const render = lines => {
    save('lines.json',JSON.stringify(lines));
    if (!speech) return false;
    const result = execFileSync('powershell.exe',['-NoProfile','-NonInteractive','-File','scripts/video/voice.ps1',dir],{encoding:'utf8'});
    console.log(result.trim());
    return !result.includes('No local English voice');
  };
  const audio = render(groups.flat());
  const rate = 22050;
  const track = Buffer.alloc(rate * 2 * duration);
  const cues = [];
  for (const [i,lines] of groups.entries()) {
    const scene = scenes[i];
    const span = scene.end - scene.start;
    let used;
    for (let speed = 0; speed <= 4; speed++) {
      if (audio && speed) render(lines.map(({text,file}) => ({text,file,rate:speed})));
      for (const l of lines) {
        if (audio) {
          const path = join(dir,l.file);
          assert(existsSync(path));
          const buf = readFileSync(path);
          const p = buf.indexOf('data',36);
          assert(p >= 36 && buf.readUInt32LE(24) === rate && buf.readUInt16LE(22) === 1 && buf.readUInt16LE(34) === 16);
          l.pcm = buf.subarray(p+8,p+8+buf.readUInt32LE(p+4));
        }
        l.length = audio ? l.pcm.length / (rate*2) : l.text.length/18;
      }
      used = lines.reduce((sum,l)=>sum+l.length,0);
      if (!audio || used < span - 1) break;
    }
    if (audio) assert(used < span - 1,'Speech exceeds scene duration');
    const gap = audio ? (span-used)/(lines.length+1) : 0.4;
    let start = scene.start + Math.min(gap,1.2);
    for (const l of lines) {
      const length = audio ? l.length+gap : l.length/used*(span-gap);
      const end = Math.min(scene.end,start+length);
      if (audio) l.pcm.copy(track,Math.round(start*rate)*2);
      cues.push([cues.length+1,stamp(start)+' --> '+stamp(end-0.04),l.text].join('\n'));
      start += length;
    }
    console.log(scene.title, used.toFixed(1), 'seconds of speech in',span);
  }
  save('captions.srt',cues.join('\n\n')+'\n');
  if (audio) save('voice.pcm',track);
  return audio;
}
