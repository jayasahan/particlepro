(() => {
  const { Particles, patterns, interactions } = UkussaParticles;
  const $ = id => document.getElementById(id);
  const palettes = { aurora: ['#8b9dff','#65ead0','#ffffff'], ember: ['#ff6b35','#ffb563','#ffe8ad'], candy: ['#ff70ba','#b98aff','#79dfff'], mono: ['#ffffff','#aebbd0','#65738b'] };
  const initial = { pattern: 'galaxy', count: 400, interaction: 140 };
  const effect = new Particles('#scene', initial);
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const threeD = ['stars','galaxy','sphere','helix','tunnel'];
  const ranges = [ ['count','Particles',0,2000,10], ['speed','Speed',0,4,0.1], ['size','Size',0.5,10,0.5], ['opacity','Opacity',0,1,0.05], ['spread','Spread',0.1,3,0.1], ['rotation','3D rotation',-2,2,0.1], ['perspective','Camera distance',100,2000,50], ['interaction','Pointer radius',0,500,10], ['interactionStrength','Pointer strength',0,5,0.1], ['pixelRatio','Pixel ratio cap',0.5,4,0.5] ];
  patterns.forEach(name => $('pattern').add(new Option(name[0].toUpperCase()+name.slice(1),name)));
  interactions.forEach(name => $('interactionMode').add(new Option(name[0].toUpperCase()+name.slice(1),name)));
  for (const [key,label,min,max,step] of ranges) {
    const wrapper = document.createElement('label'); wrapper.className = 'control';
    wrapper.innerHTML = `<span>${label}<output id="${key}-value"></output></span><input id="${key}" type="range" min="${min}" max="${max}" step="${step}">`;
    $('ranges').append(wrapper);
    $(key).addEventListener('input', () => { effect.configure({[key]:Number($(key).value)}); sync(); });
  }
  function sync() {
    const o = effect.options, depth = threeD.includes(o.pattern);
    for (const [key] of ranges) { $(key).value = o[key]; $(key+'-value').value = o[key]; }
    for (const key of ['rotation','perspective']) { $(key).disabled = !depth; $(key).closest('label').classList.toggle('disabled',!depth); }
    $('interactionMode').value = o.interactionMode;
    $('pattern').value = o.pattern; $('background').value = o.background; $('motion').checked = o.respectReducedMotion;
    $('badge').textContent = `${o.pattern.toUpperCase()} / ${depth ? '3D DEPTH' : '2D MOTION'}`;
    $('toggle').textContent = effect.running ? 'Pause' : 'Resume';
    $('status').textContent = !effect.running ? 'Paused. Adjust controls or resume playback.' : motion.matches && o.respectReducedMotion ? 'Static preview: your system requests reduced motion.' : 'Live preview';
    const {autoStart,...config} = o;
    $('snippet').textContent = '<canvas id="particles" style="width:100%;height:400px" aria-hidden="true"></canvas>\n<script src="./dist/particles.global.js"><'+'/script>\n<script>\n  const effect = new UkussaParticles.Particles("#particles", '+JSON.stringify(config,null,2)+');\n<'+'/script>';
  }
  $('pattern').onchange = () => { effect.configure({pattern:$('pattern').value});sync(); };
  $('interactionMode').onchange = () => { effect.configure({interactionMode:$('interactionMode').value});sync(); };
  $('palette').onchange = () => { effect.configure({colors:palettes[$('palette').value]});sync(); };
  $('background').oninput = () => { effect.configure({background:$('background').value});sync(); };
  $('motion').onchange = () => { effect.configure({respectReducedMotion:$('motion').checked});sync(); };
  $('toggle').onclick = () => { effect.running ? effect.pause() : effect.start();sync(); };
  $('reset').onclick = () => { effect.configure({...UkussaParticles.defaults,...initial});effect.start();$('palette').value='aurora';sync(); };
  $('copy').onclick = async () => {
    try { await navigator.clipboard.writeText($('snippet').textContent); $('copy').textContent='Copied!'; }
    catch { const range=document.createRange();range.selectNodeContents($('snippet')); const selection=window.getSelection();selection.removeAllRanges();selection.addRange(range);$('copy').textContent='Selected: press Ctrl/Cmd+C'; }
    setTimeout(()=>{$('copy').textContent='Copy HTML';},2500);
  };
  motion.addEventListener('change',sync);
  sync();
})();
