<canvas id="particles" style="width:100%;height:400px" aria-hidden="true"></canvas>
<script src="./dist/particles.global.js"></script>
<script>
  const effect = new UkussaParticles.Particles("#particles", {
  "pattern": "confetti",
  "count": 400,
  "speed": 0.3,
  "size": 2,
  "opacity": 1,
  "colors": [
    "#ff6b35",
    "#ffb563",
    "#ffe8ad"
  ],
  "background": "#090e20",
  "spread": 1,
  "rotation": 0.2,
  "perspective": 600,
  "interaction": 140,
  "interactionMode": "bubble",
  "interactionStrength": 1,
  "pixelRatio": 2,
  "respectReducedMotion": true
});
</script>