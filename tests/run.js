// Runs the browser tests. Usage: node tests/run.js [name ...] [-j 2] [--shard 1/4]
// Each test drives the real game in Chromium and prints what it saw. A test passes if it exits cleanly, reports no page
// errors, never gets stuck, and its output matches every pattern listed for it below.
const { spawn } = require('child_process'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), OUT = path.join(__dirname, 'out');
const TESTS = {
  'backup': [/^ALL OK$/m],
  'settings': [/^ALL OK$/m],
  'new-game': [/typing true/, /name Sam Wa/, /look \[\{"hood":0,"skin":2/],
  'touch-controls': [/typing true/, /tname AB/, /"team":\["phoenixel"\],"busy":false/, /after dpad \{"x":(1\d|[789])/],
  'dev-toggle': [/default \{"on":false.*opens false/, /wrong code.*"on":false/, /secret on.*"on":true/, /after reload \{"on":true.*opens true/, /secret off.*"on":false.*opens false/],
  'gift-codes': [/start \{"cores":5,/, /helloworld \{"cores":15,/, /HelloWorld \{"cores":15,/, /glitched .*glitchimp:10/],
  'held-items': [/after give \[\["regencache"\],0,1\]/, /after swap \[\["failsafe"\],1,0\]/, /after take \[\["-"\],1,1\]/],
  'items-and-abilities': [/after shard .*kitsunode/, /cache .*"hypercore":6/, /seal_shrine_5_27/],
  'shops': [/discs bought disc_lavascript:1/, /dug \[ 1, 0/, /taught \[ 'nightglide,eclipse/],
  'home-decor': [/after 6 \[6,2500,50000\]/, /arranged \{"fern":false/],
  'easter-eggs': [/konami true/, /duck \[ true/, /pip \[ true, true \]/, /404 \[ true/, /egg_konami:true egg_name:true egg_pip:true egg_steps:true egg_duck:true egg_404:true/],
  'code-scripts': [/1 pickup \{"snips":1/, /3 compiled .*moon\.hit\(aim\)/, /5 battle ran true/, /6 refused true/, /7 double order .*ran moon\.run\(zzz,fast\)/],
  'code-scripts-save': [/"scr_1","scr_2"\]/, /"names":\["moon\.hit\(zzz\)","moon\.run\(zzz\)"\]/],
  'snippet-spots': [/bad 0/],
  'double-battle': [/result win/],
  'side-quests': [/ada end .*"done"/, /swap end .*"done"/, /stars end .*"done"/, /beta end .*"done"/, /ymir end .*"done"/],
  'home-splice-ride': [/spliced .*x_kyubyte_golemframe:30/, /recv .*lumoth:22/, /ride moved/, /flew \{"map":"city"/, /ach home,splice1,(?=.*gift)(?=.*trade).*ride/],
  'story-city-volcano': [/chef \[ 1, 'none' \]/, /forge .*,forge"/],
  'story-peaks-archive': [/raijin .*,tempest"/, /mira3 .*,mira3"/, /akash .*,rootg"/, /vault \[ 1, 5/],
  'story-kernel': [/ending .*,kernel"/, /bound \[ true/, /champ .*,arena1"/],
  'story-legacy-net': [/wardens .*wardens1/, /purge .*ch5done/, /prime .*,prime"/, /core .*,ch6"/],
  'story-shore-hollow': [/pylon3 .*giftRoot/, /vault .*kadeFree/, /ritual .*"main7":"done"/, /ach .*wake/],
  'story-hollow-choice': [/maw .*,ch8".*"fate":"left","lean":"restore"/],
  'story-endings': [/open .*"open\\":true/, /ach .*end_balance,end_restore,end_open/],
};
const args = process.argv.slice(2), opt = (f, d) => { const i = args.indexOf(f); return i < 0 ? d : args.splice(i, 2)[1]; };
const jobs = +opt('-j', 1), [shard, shards] = opt('--shard', '1/1').split('/').map(Number);
const bad = args.filter(a => !TESTS[a]); if (bad.length) { console.error('Unknown test: ' + bad.join(', ') + '\nTests: ' + Object.keys(TESTS).join(' ')); process.exit(2); }
const list = (args.length ? args : Object.keys(TESTS)).filter((_, i) => i % shards === shard - 1);
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.md': 'text/plain' };
const server = http.createServer((q, r) => {
  const f = path.join(ROOT, decodeURIComponent(new URL(q.url, 'http://x').pathname));
  fs.readFile(f.startsWith(ROOT) ? f : '', (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(e ? '' : d); });
});
function run(name, url) {
  return new Promise(res => {
    const dir = path.join(OUT, name); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
    const t0 = Date.now(), p = spawn(process.execPath, [path.join(__dirname, name + '.js')], { cwd: dir, env: Object.assign({}, process.env, { MYTHCODE_URL: url }) });
    let out = ''; p.stdout.on('data', d => { out += d; }); p.stderr.on('data', d => { out += d; });
    const kill = setTimeout(() => { out += '\nTIMED OUT'; p.kill('SIGKILL'); }, 12 * 60000);
    p.on('close', code => {
      clearTimeout(kill); fs.writeFileSync(path.join(dir, 'output.txt'), out);
      const why = [];
      if (code) why.push('exit code ' + code);
      if (/NOT IDLE|NO TEXT|TIMED OUT/.test(out)) why.push('got stuck');
      if (!/no errors|errs \[\]/.test(out)) why.push('page errors');
      for (const re of TESTS[name]) if (!re.test(out)) why.push('no match for ' + re);
      console.log(`${why.length ? 'FAIL' : 'pass'}  ${name}  ${Math.round((Date.now() - t0) / 1000)}s${why.map(w => '\n      ' + w).join('')}`);
      if (why.length) console.log(out.split('\n').slice(-25).map(l => '      | ' + l.slice(0, 300)).join('\n'));
      res(!why.length);
    });
  });
}
server.listen(0, '127.0.0.1', async () => {
  const url = `http://127.0.0.1:${server.address().port}/`, queue = list.slice(); let failed = 0;
  await Promise.all(Array.from({ length: jobs }, async () => { while (queue.length) if (!await run(queue.shift(), url)) failed++; }));
  console.log(`\n${list.length - failed} of ${list.length} passed. Output and screenshots are in tests/out.`);
  server.close(); process.exit(failed ? 1 : 0);
});
