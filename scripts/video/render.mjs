import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, renameSync, statSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { capture } from './capture.mjs';
import { duration, narrate } from './narration.mjs';

const dir = resolve('dist/demo/work');
mkdirSync(dir,{recursive:true});
const local = join(process.env.LOCALAPPDATA || '', 'ChaosEngineTools', 'ffmpeg.exe');
const ffmpeg = process.env.FFMPEG || (existsSync(local) ? local : 'ffmpeg');
const output = '../Chaos-Engine.mp4';
const mode = process.argv[2] || 'all';
assert(['all','preview','assemble','verify'].includes(mode));

function ff(...args) {
  const result = spawnSync(ffmpeg,['-hide_banner','-nostdin','-y',...args],{
    cwd:dir,maxBuffer:128*1024*1024
  });
  if (result.error) throw result.error;
  if (result.status !== 0) throw Error(result.stderr.toString().slice(-2000));
  return result;
}

function inspect(file) {
  const log = ff('-i',file,'-t','0.1','-f','null','-').stderr.toString();
  const match = log.match(/Duration: (\d+):(\d+):(\d+\.\d+)/);
  assert(match,'Missing duration for '+file);
  const seconds = Number(match[1])*3600+Number(match[2])*60+Number(match[3]);
  return {seconds, streams:log.split('Stream mapping:')[0].split(/\r?\n/).filter(line=>line.includes('Stream #')).join('\n')};
}

function assemble(audio) {
  const take = inspect('take.webm');
  // Drop the startup slate and the extra second held after the last scene.
  const head = take.seconds-duration-1;
  assert(head>=-0.2 && head<12,'Unexpected capture duration: '+take.seconds);
  const source = ['-ss',String(Math.max(0,head)),'-i','take.webm'];
  if (audio) source.push('-f','s16le','-ar','22050','-ac','1','-i','voice.pcm');
  const captions = "subtitles=captions.srt:force_style='FontName=Segoe UI,FontSize=15,Bold=1,Alignment=10,MarginL=16,MarginR=16,Outline=0,Shadow=0'";
  // Render centered subtitles on their own opaque lower band, below the browser.
  const filter = '[0:v]fps=25,crop=1280:616:0:0[app];color=c=0x081729:s=1280x720:r=25,'+
    captions+',crop=1280:104:0:308[subs];[app][subs]vstack=shortest=1[out]';
  const log = ff(...source,'-filter_complex',filter,'-map','[out]',
    ...(audio ? ['-map','1:a','-af','loudnorm=I=-16:TP=-1.5:LRA=9','-ar','48000','-c:a','aac','-b:a','128k'] : []),
    '-t',String(duration),'-c:v','libx264','-preset','veryfast','-crf','16','-pix_fmt','yuv420p',
    '-movflags','+faststart',output).stderr.toString();
  console.log(log.split(/\r?\n/).find(l=>l.includes('fontselect:')));
}

function verify() {
  const {seconds,streams} = inspect(output);
  console.log(resolve(dir,output),statSync(resolve(dir,output)).size,'bytes',seconds,'seconds',streams);
  assert.equal(seconds,duration);
  assert.match(streams,/Video: h264.*1280x720.*25 fps/);
  if (/Audio:/.test(streams)) {
    assert.match(streams,/Audio: aac/);
    const log = ff('-i',output,'-vn','-af','volumedetect','-f','null','-').stderr.toString();
    const db = Number(log.match(/mean_volume: ([-.\d]+) dB/)?.[1]);
    assert(db > -40 && db < 0);
    console.log('Mean audio level',db,'dB');
  } else console.log('Captions only');
  // Compare the bright letter pixels in the fixed badge with the inspected opening frame.
  const pixels = ff('-v','error','-i',output,'-vf','crop=352:30:884:18,format=gray',
    '-f','rawvideo','pipe:1').stdout;
  const width = 352*30;
  assert.equal(pixels.length,width*duration*25);
  let worst = 0;
  let ink = 0;
  for (let p=0;p<width;p++) if (pixels[p]>135) ink++;
  assert(ink>1000 && ink<6000,'Check first-frame disclosure');
  for (let start=0;start<pixels.length;start+=width) {
    let delta=0;
    for(let p=0;p<width;p++) if ((pixels[p]>135)!==(pixels[start+p]>135)) delta++;
    worst=Math.max(worst,delta/ink);
  }
  console.log('Disclosure frames',pixels.length/width,'maximum changed fraction of glyph pixels',worst);
  assert(worst<0.10,'Disclosure region changed');
  const samples = [3,38,56,82,104,130,154,187,211,230,261];
  for (const t of samples) ff('-ss',String(t),'-i',output,'-frames:v','1','shot-'+t+'.png');
  const cues = readFileSync(join(dir,'captions.srt'),'utf8').trim().split(/\r?\n\r?\n/);
  const band = ff('-v','error','-i',output,'-vf','fps=4,crop=1280:104:0:616,scale=320:26,format=gray',
    '-f','rawvideo','pipe:1').stdout;
  for (const cue of cues) {
    const times = [...cue.matchAll(/00:(\d+):(\d+),(\d+)/g)].map(([,m,s,ms]) => m*60+Number(s)+ms/1000);
    const frame = Math.floor((times[0]+times[1])*2);
    const line = band.subarray(frame*320*26,(frame+1)*320*26);
    assert(line.some(v => v>150),'Missing caption: '+cue);
    assert(!line.subarray(0,320).some(v => v>90) && !line.subarray(-320).some(v => v>90),'Clipped caption: '+cue);
  }
  console.log(cues.length,'captions and',samples.length,'review frames');
}

ff('-version');
if (mode === 'preview') await capture(dir,true);
else {
  if (mode !== 'verify') {
    const audio = narrate(dir);
    if (mode === 'all') renameSync(await capture(dir),join(dir,'take.webm'));
    assemble(audio);
  }
  verify();
}
