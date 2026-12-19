/* Realistic seeded night sky canvas with Milky Way, twinkle, dawn fade and one shooting star */
(function () {
  var canvas = document.getElementById('star-canvas');
  if (!canvas || !canvas.getContext) {
    return;
  }

  var ctx = canvas.getContext('2d');
  var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var width = 0;
  var height = 0;
  var dpr = 1;
  var isMobile = false;
  var stars = [];
  var milkyCanvas = null;

  var heroProgress = 0;
  var heroVisible = true;
  var rafId = null;
  var lastFrameTime = 0;
  var startTime = performance.now();

  var shootingStar = null;
  var shootingStarUsed = false;
  var shootingStarTimer = null;

  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function gaussian(rand) {
    var u = Math.max(rand(), 1e-6);
    var v = rand();
    return Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
  }

  function pickColor(rand) {
    var r = rand();
    if (r < 0.72) {
      return { r: 255, g: 255, b: 255 }; // crisp white
    }
    if (r < 0.87) {
      return { r: 207, g: 224, b: 255 }; // pale blue #CFE0FF
    }
    return { r: 255, g: 230, b: 199 }; // pale warm #FFE6C7
  }

  function buildMilkyWayBuffer() {
    milkyCanvas = document.createElement('canvas');
    milkyCanvas.width = Math.max(1, Math.round(width));
    milkyCanvas.height = Math.max(1, Math.round(height));
    var mctx = milkyCanvas.getContext('2d');
    if (!mctx) {
      return;
    }

    mctx.save();
    // Diagonal band sweeping from lower-left to upper-right across the sky
    mctx.translate(width * 0.5, height * 0.36);
    mctx.rotate(-0.42);

    var bandW = width * 1.45;
    var bandH = Math.max(130, height * 0.34);

    // Outer soft lake-blue haze
    var outerGrad = mctx.createLinearGradient(0, -bandH, 0, bandH);
    outerGrad.addColorStop(0, 'rgba(47, 127, 163, 0)');
    outerGrad.addColorStop(0.32, 'rgba(47, 127, 163, 0.05)');
    outerGrad.addColorStop(0.5, 'rgba(228, 240, 244, 0.11)');
    outerGrad.addColorStop(0.68, 'rgba(47, 127, 163, 0.05)');
    outerGrad.addColorStop(1, 'rgba(47, 127, 163, 0)');

    mctx.fillStyle = outerGrad;
    mctx.fillRect(-bandW / 2, -bandH, bandW, bandH * 2);

    // Soft bright dust clouds along the band core
    var rand = mulberry32(8419);
    for (var i = 0; i < 8; i++) {
      var cx = (rand() - 0.5) * bandW * 0.72;
      var cy = (rand() - 0.5) * bandH * 0.28;
      var rx = bandH * (0.65 + rand() * 0.75);
      var cloud = mctx.createRadialGradient(cx, cy, 0, cx, cy, rx);
      cloud.addColorStop(0, 'rgba(228, 240, 244, 0.06)');
      cloud.addColorStop(0.55, 'rgba(47, 127, 163, 0.03)');
      cloud.addColorStop(1, 'rgba(47, 127, 163, 0)');
      mctx.fillStyle = cloud;
      mctx.beginPath();
      mctx.arc(cx, cy, rx, 0, Math.PI * 2);
      mctx.fill();
    }

    mctx.restore();
  }

  function generateStars() {
    var rand = mulberry32(20261219);
    stars = [];

    var baseCount = isMobile ? 450 : 900;
    var milkyCount = Math.round(baseCount * 0.4);
    var skyMaxY = height * 0.86;

    // General sky stars (denser near zenith, thinner & dimmer near horizon)
    for (var i = 0; i < baseCount; i++) {
      var x = rand() * width;
      var yNorm = Math.pow(rand(), 1.55); // biased toward top
      var y = yNorm * skyMaxY;

      var bucket = rand();
      var radius;
      var alpha;
      var twinkleAmp;
      var fadeAt;
      var isBright = false;

      if (bucket < 0.8) {
        // Faint (~80%)
        radius = 0.4 + rand() * 0.4;
        alpha = 0.25 + rand() * 0.25;
        twinkleAmp = 0.03 + rand() * 0.05;
        fadeAt = 0.16 + rand() * 0.14; // gone around 25%
      } else if (bucket < 0.97) {
        // Medium (~17%)
        radius = 0.8 + rand() * 0.4;
        alpha = 0.5 + rand() * 0.3;
        twinkleAmp = 0.05 + rand() * 0.07;
        fadeAt = 0.34 + rand() * 0.22; // gone around 45-55%
      } else {
        // Bright (~3%)
        radius = 1.3 + rand() * 0.7;
        alpha = 0.85 + rand() * 0.15;
        twinkleAmp = 0.08 + rand() * 0.12;
        fadeAt = 0.56 + rand() * 0.16; // gone around 70%
        isBright = true;
      }

      // Atmospheric extinction near horizon
      var horizonFactor = 1 - Math.max(0, (yNorm - 0.55) / 0.45) * 0.72;
      alpha *= horizonFactor;

      stars.push({
        x: x,
        y: y,
        r: radius,
        baseAlpha: alpha,
        color: pickColor(rand),
        phase: rand() * Math.PI * 2,
        period: 2 + rand() * 5,
        twinkleAmp: twinkleAmp,
        fadeAt: fadeAt,
        bright: isBright
      });
    }

    // Milky Way Gaussian band stars (~40% extra tiny stars)
    var angle = -0.42;
    var cosA = Math.cos(angle);
    var sinA = Math.sin(angle);
    var cx = width * 0.5;
    var cy = height * 0.36;
    var bandSpread = Math.max(54, height * 0.12);

    for (var j = 0; j < milkyCount; j++) {
      var lx = (rand() - 0.5) * width * 1.45;
      var ly = gaussian(rand) * bandSpread;

      var sx = cx + lx * cosA - ly * sinA;
      var sy = cy + lx * sinA + ly * cosA;
      if (sx < 0 || sx > width || sy < 0 || sy > skyMaxY) {
        continue;
      }

      var mNorm = sy / skyMaxY;
      var mHorizon = 1 - Math.max(0, (mNorm - 0.55) / 0.45) * 0.72;
      stars.push({
        x: sx,
        y: sy,
        r: 0.35 + rand() * 0.45,
        baseAlpha: (0.18 + rand() * 0.28) * mHorizon,
        color: pickColor(rand),
        phase: rand() * Math.PI * 2,
        period: 2.5 + rand() * 4.5,
        twinkleAmp: 0.03 + rand() * 0.04,
        fadeAt: 0.14 + rand() * 0.18,
        bright: false
      });
    }
  }

  function resize() {
    var rect = canvas.getBoundingClientRect();
    width = Math.max(1, rect.width || window.innerWidth);
    height = Math.max(1, rect.height || window.innerHeight);
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    isMobile = window.innerWidth < 768;

    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    buildMilkyWayBuffer();
    generateStars();
    drawFrame(performance.now(), reducedMotion);
  }

  function drawFrame(now, isStatic) {
    ctx.clearRect(0, 0, width, height);

    // Milky Way soft glow fades with early dawn
    if (milkyCanvas) {
      var mwFade = Math.max(0, 1 - heroProgress / 0.44);
      if (mwFade > 0.005) {
        ctx.save();
        ctx.globalAlpha = mwFade;
        ctx.drawImage(milkyCanvas, 0, 0, width, height);
        ctx.restore();
      }
    }

    var elapsed = (now - startTime) / 1000;

    for (var i = 0; i < stars.length; i++) {
      var s = stars[i];

      // Individual dawn fade threshold
      var fadeSpan = 0.12;
      var visibility = 1 - Math.max(0, Math.min(1, (heroProgress - (s.fadeAt - fadeSpan)) / fadeSpan));
      if (visibility <= 0.005) {
        continue;
      }

      var twinkle = 1;
      if (!isStatic) {
        var wave = Math.sin((elapsed * Math.PI * 2) / s.period + s.phase);
        twinkle = 1 + wave * s.twinkleAmp;
      }

      var alpha = Math.max(0, Math.min(1, s.baseAlpha * twinkle * visibility));
      if (alpha <= 0.005) {
        continue;
      }

      if (s.bright) {
        // Soft radial halo ~3x radius at low alpha
        var haloR = s.r * 3.2;
        var halo = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, haloR);
        halo.addColorStop(0, 'rgba(' + s.color.r + ',' + s.color.g + ',' + s.color.b + ',' + (alpha * 0.42).toFixed(3) + ')');
        halo.addColorStop(1, 'rgba(' + s.color.r + ',' + s.color.g + ',' + s.color.b + ',0)');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(s.x, s.y, haloR, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = 'rgba(' + s.color.r + ',' + s.color.g + ',' + s.color.b + ',' + alpha.toFixed(3) + ')';
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // One rare shooting star across the upper-left sky
    if (shootingStar && !isStatic) {
      var age = (now - shootingStar.start) / 1000;
      if (age >= shootingStar.duration) {
        shootingStar = null;
      } else {
        var t = age / shootingStar.duration;
        var ease = 1 - Math.pow(1 - t, 2);
        var headX = shootingStar.x + shootingStar.dx * ease;
        var headY = shootingStar.y + shootingStar.dy * ease;
        var tailLen = 120;
        var len = Math.hypot(shootingStar.dx, shootingStar.dy);
        var tailX = headX - (shootingStar.dx / len) * tailLen;
        var tailY = headY - (shootingStar.dy / len) * tailLen;
        var sAlpha = Math.sin(t * Math.PI) * 0.85 * Math.max(0, 1 - heroProgress / 0.38);

        if (sAlpha > 0.01) {
          var grad = ctx.createLinearGradient(headX, headY, tailX, tailY);
          grad.addColorStop(0, 'rgba(255, 250, 240, ' + sAlpha.toFixed(3) + ')');
          grad.addColorStop(1, 'rgba(207, 224, 255, 0)');
          ctx.strokeStyle = grad;
          ctx.lineWidth = 1.4;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(headX, headY);
          ctx.lineTo(tailX, tailY);
          ctx.stroke();
        }
      }
    }
  }

  function loop(now) {
    if (!heroVisible || document.hidden || reducedMotion) {
      rafId = null;
      return;
    }

    // Throttle to ~30 fps
    if (now - lastFrameTime >= 33) {
      lastFrameTime = now;
      drawFrame(now, false);
    }

    rafId = window.requestAnimationFrame(loop);
  }

  function startLoop() {
    if (reducedMotion || rafId !== null || !heroVisible || document.hidden) {
      return;
    }
    rafId = window.requestAnimationFrame(loop);
  }

  function stopLoop() {
    if (rafId !== null) {
      window.cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  function handleVisibility() {
    if (document.hidden) {
      stopLoop();
    } else {
      startLoop();
    }
  }

  var resizeTimer = null;
  window.addEventListener('resize', function () {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(resize, 160);
  });
  document.addEventListener('visibilitychange', handleVisibility);

  // Public API used by js/main.js
  window.LadakhStars = {
    setProgress: function (p) {
      heroProgress = Math.max(0, Math.min(1, p));
      if (!reducedMotion) {
        canvas.style.transform = 'rotate(' + (heroProgress * 1.05).toFixed(3) + 'deg)';
      }
      if (heroVisible && !document.hidden && !reducedMotion) {
        drawFrame(performance.now(), false);
      }
    },
    setActive: function (active) {
      heroVisible = Boolean(active);
      if (heroVisible) {
        startLoop();
      } else {
        stopLoop();
      }
    },
    scheduleShootingStar: function () {
      if (reducedMotion || isMobile || shootingStarUsed) {
        return;
      }
      shootingStarUsed = true;
      shootingStarTimer = window.setTimeout(function () {
        if (!heroVisible || document.hidden || heroProgress > 0.35) {
          return;
        }
        shootingStar = {
          x: width * 0.08,
          y: height * 0.11,
          dx: Math.min(340, width * 0.28),
          dy: Math.min(150, height * 0.22),
          duration: 0.6,
          start: performance.now()
        };
        startLoop();
      }, 4000);
    },
    destroy: function () {
      stopLoop();
      window.clearTimeout(shootingStarTimer);
    }
  };

  resize();
  if (!reducedMotion) {
    startLoop();
  }
})();
