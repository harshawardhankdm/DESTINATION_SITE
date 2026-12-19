/* Climb to dawn: GSAP + ScrollTrigger + Lenis choreography */
(function () {
  var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hasLibs = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';

  // Split tip paragraph into individual word spans cleanly even without animation.
  var splitTarget = document.querySelector('[data-split-words]');
  if (splitTarget) {
    var words = splitTarget.textContent.trim().split(/\s+/);
    splitTarget.textContent = '';
    words.forEach(function (word) {
      var span = document.createElement('span');
      span.className = 'word';
      span.textContent = word;
      splitTarget.appendChild(span);
    });
  }

  // Build vertical altitude ruler ticks (sliding past the fixed marker on desktop).
  var ticksContainer = document.querySelector('[data-ruler-ticks]');
  var TOTAL_TICKS = 48;
  if (ticksContainer) {
    var frag = document.createDocumentFragment();
    for (var t = 0; t <= TOTAL_TICKS; t++) {
      var tick = document.createElement('span');
      tick.className = t % 4 === 0 ? 'ruler-tick ruler-tick--major' : 'ruler-tick';
      frag.appendChild(tick);
    }
    ticksContainer.appendChild(frag);
  }

  // If reduced motion or CDN failed, show final accessible state with no pinning or loader.
  if (reducedMotion || !hasLibs) {
    document.documentElement.classList.remove('js-anim');
    return;
  }

  gsap.registerPlugin(ScrollTrigger);

  // Connect Lenis smooth scroll to ScrollTrigger when available.
  var lenis = null;
  var currentVelocity = 0;
  if (typeof window.Lenis !== 'undefined') {
    lenis = new Lenis({
      duration: 1.15,
      easing: function (val) {
        return Math.min(1, 1.001 - Math.pow(2, -10 * val));
      },
      smoothWheel: true
    });

    lenis.on('scroll', function (e) {
      currentVelocity = typeof e.velocity === 'number' ? e.velocity : 0;
      ScrollTrigger.update();
    });
    gsap.ticker.add(function (time) {
      lenis.raf(time * 1000);
    });
    gsap.ticker.lagSmoothing(0);
  }

  // Smooth anchor navigation (including "See the highlights" and "Back to the start").
  document.querySelectorAll('a[href^="#"]').forEach(function (link) {
    link.addEventListener('click', function (event) {
      var hash = link.getAttribute('href');
      if (hash === '#hero' || link.hasAttribute('data-back-top')) {
        event.preventDefault();
        if (lenis) {
          lenis.scrollTo(0, { duration: 1.3 });
        } else {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
        return;
      }
      var target = hash && hash.length > 1 ? document.querySelector(hash) : null;
      if (!target) {
        return;
      }
      event.preventDefault();
      if (lenis) {
        lenis.scrollTo(target, { duration: 1.25 });
      } else {
        target.scrollIntoView({ behavior: 'smooth' });
      }
    });
  });

  function refreshAll() {
    ScrollTrigger.refresh();
  }
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(refreshAll);
  }
  window.addEventListener('load', refreshAll);

  // Prep hero letters off-mask for entrance; wait for document.fonts.ready + loader.
  var heroChars = gsap.utils.toArray('.hero-wordmark .char');
  gsap.set(heroChars, { yPercent: 112 });

  var fontsReadyPromise = document.fonts && document.fonts.ready
    ? document.fonts.ready
    : Promise.resolve();
  var heroEntranceStarted = false;

  function runHeroEntrance() {
    if (heroEntranceStarted) {
      return;
    }
    heroEntranceStarted = true;
    fontsReadyPromise.then(function () {
      gsap.to(heroChars, {
        yPercent: 0,
        duration: 0.85,
        stagger: 0.05,
        ease: 'power3.out'
      });
    });
  }

  // Scene 0: Loader (~1.5 s) — growing terracotta circle, 0 to 3,500 m, horizontal split
  var loader = document.querySelector('.loader');
  var loaderNum = document.querySelector('[data-loader-count]');
  var loaderCircle = document.querySelector('.loader-circle');
  var loaderSeam = document.querySelector('.loader-seam');
  var loaderReadout = document.querySelector('.loader-readout');
  var loaderTop = document.querySelector('.loader-panel--top');
  var loaderBottom = document.querySelector('.loader-panel--bottom');

  if (loader && loaderNum) {
    if (lenis) {
      lenis.stop();
    }
    var countObj = { val: 0 };
    var loaderTl = gsap.timeline({
      onComplete: function () {
        loader.style.display = 'none';
        if (lenis) {
          lenis.start();
        }
        if (window.LadakhStars) {
          window.LadakhStars.scheduleShootingStar();
        }
        refreshAll();
      }
    });

    loaderTl
      .to(
        countObj,
        {
          val: 3500,
          duration: 0.95,
          ease: 'power2.out',
          onUpdate: function () {
            loaderNum.textContent = Math.round(countObj.val).toLocaleString('en-US');
          }
        },
        0
      )
      .to(
        loaderCircle,
        {
          scale: 1,
          duration: 0.9,
          ease: 'power3.out'
        },
        0
      )
      .to(
        loaderSeam,
        {
          scaleX: 1,
          duration: 0.85,
          ease: 'power2.inOut'
        },
        0.1
      )
      .to(
        [loaderReadout, loaderCircle, loaderSeam],
        {
          opacity: 0,
          duration: 0.2,
          ease: 'power1.out'
        },
        0.92
      )
      .set(loader, { pointerEvents: 'none' }, 1.02)
      .to(
        loaderTop,
        {
          yPercent: -101,
          duration: 0.56,
          ease: 'power3.inOut'
        },
        1.02
      )
      .to(
        loaderBottom,
        {
          yPercent: 101,
          duration: 0.56,
          ease: 'power3.inOut'
        },
        1.02
      )
      .add(runHeroEntrance, 1.22);
  } else {
    runHeroEntrance();
    if (window.LadakhStars) {
      window.LadakhStars.scheduleShootingStar();
    }
  }

  // Scene 2: Fixed altitude ruler (3,500 m -> 5,359 m) + sliding tick marks
  var altEl = document.querySelector('[data-alt-value]');
  var placeEl = document.querySelector('[data-alt-place]');
  var altState = { value: 3500 };

  var quickAlt = altEl
    ? gsap.quickTo(altState, 'value', {
        duration: 0.35,
        ease: 'power2.out',
        onUpdate: function () {
          altEl.textContent = Math.round(altState.value).toLocaleString('en-US');
        }
      })
    : null;

  var quickTicks = ticksContainer
    ? gsap.quickTo(ticksContainer, 'y', { duration: 0.28, ease: 'power2.out' })
    : null;

  var rulerPlaces = [
    { at: 0.0, name: 'Leh' },
    { at: 0.24, name: 'Thiksey' },
    { at: 0.36, name: 'Khardung La' },
    { at: 0.48, name: 'Nubra' },
    { at: 0.62, name: 'Pangong' },
    { at: 0.88, name: 'Khardung La' }
  ];

  // Each tick step ≈ 9.2px (1px tick + 8px gap + border variance)
  var tickTravelPx = ticksContainer ? Math.max(240, ticksContainer.scrollHeight - 24) : 380;

  ScrollTrigger.create({
    start: 0,
    end: 'max',
    onRefresh: function () {
      if (ticksContainer) {
        tickTravelPx = Math.max(240, ticksContainer.scrollHeight - 24);
      }
    },
    onUpdate: function (self) {
      var p = self.progress;
      if (quickAlt) {
        quickAlt(3500 + p * (5359 - 3500));
      }
      if (quickTicks) {
        quickTicks(-p * tickTravelPx);
      }
      if (placeEl) {
        var current = rulerPlaces[0].name;
        for (var i = 0; i < rulerPlaces.length; i++) {
          if (p >= rulerPlaces[i].at) {
            current = rulerPlaces[i].name;
          }
        }
        if (placeEl.textContent !== current) {
          placeEl.textContent = current;
        }
      }
    }
  });

  // Scene 1: Hero pinned climb (~250vh, scrubbed)
  var flagGroup = document.querySelector('[data-flag-group]');
  var heroWordmark = document.querySelector('.hero-wordmark');
  var isMobileView = window.innerWidth < 768;

  var heroTl = gsap.timeline({
    scrollTrigger: {
      trigger: '#hero',
      start: 'top top',
      end: '+=250%',
      pin: true,
      scrub: 1,
      anticipatePin: 1,
      onUpdate: function (self) {
        if (window.LadakhStars) {
          window.LadakhStars.setProgress(self.progress);
        }
      },
      onToggle: function (self) {
        if (window.LadakhStars) {
          window.LadakhStars.setActive(self.isActive);
        }
      }
    }
  });

  heroTl
    .to('.hero-sky--dawn', { opacity: 0.96, ease: 'none' }, 0)
    .to('.hero-sun', { y: '-46%', scale: 1.22, ease: 'none' }, 0)
    .to('.mountain--1', { yPercent: -6, ease: 'none' }, 0)
    .to('.prayer-flags', { yPercent: -6, ease: 'none' }, 0)
    .to('.mountain--2', { yPercent: -12, ease: 'none' }, 0)
    .to('.mountain--3', { yPercent: -18, ease: 'none' }, 0)
    .to('.mountain--4', { yPercent: -26, ease: 'none' }, 0)
    .to('.mountain--5', { yPercent: -34, ease: 'none' }, 0)
    .to('.hero-title-layer', { yPercent: -14, ease: 'none' }, 0)
    .to('.scroll-cue', { opacity: 0, y: 12, duration: 0.05, ease: 'none' }, 0);

  if (heroWordmark) {
    heroTl.fromTo(
      heroWordmark,
      { fontVariationSettings: '"wght" 700', letterSpacing: '-0.02em' },
      { fontVariationSettings: '"wght" 800', letterSpacing: '0.01em', ease: 'none' },
      0
    );
  }

  // Scroll-velocity rotation & skew for prayer flags + subtle photo skewY on highlights
  var quickFlagSkew = flagGroup
    ? gsap.quickTo(flagGroup, 'skewX', { duration: 0.45, ease: 'power3.out' })
    : null;
  var quickFlagRot = flagGroup
    ? gsap.quickTo(flagGroup, 'rotation', { duration: 0.45, ease: 'power3.out' })
    : null;
  var highlightImgs = gsap.utils.toArray('.panel-media img');
  var photoSkews = highlightImgs.map(function (img) {
    return gsap.quickTo(img, 'skewY', { duration: 0.4, ease: 'power3.out' });
  });

  var velocityResetTimer = null;
  ScrollTrigger.create({
    start: 0,
    end: 'max',
    onUpdate: function (self) {
      var rawVel = lenis ? currentVelocity * 28 : self.getVelocity();
      var clampedFlag = Math.max(-1, Math.min(1, rawVel / 1800));
      var flagScale = isMobileView ? 0.45 : 1;

      if (quickFlagSkew) {
        quickFlagSkew(clampedFlag * 10 * flagScale);
      }
      if (quickFlagRot) {
        quickFlagRot(clampedFlag * 4 * flagScale);
      }

      if (!isMobileView) {
        var clampedSkew = Math.max(-2.2, Math.min(2.2, (rawVel / 2200) * 2.2));
        for (var k = 0; k < photoSkews.length; k++) {
          photoSkews[k](clampedSkew);
        }
      }

      window.clearTimeout(velocityResetTimer);
      velocityResetTimer = window.setTimeout(function () {
        if (quickFlagSkew) {
          quickFlagSkew(0);
        }
        if (quickFlagRot) {
          quickFlagRot(0);
        }
        for (var m = 0; m < photoSkews.length; m++) {
          photoSkews[m](0);
        }
      }, 140);
    }
  });

  // Magnetic CTA (desktop pointer only)
  var magneticBtn = document.querySelector('[data-magnetic]');
  if (magneticBtn && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    var magX = gsap.quickTo(magneticBtn, 'x', { duration: 0.35, ease: 'power3.out' });
    var magY = gsap.quickTo(magneticBtn, 'y', { duration: 0.35, ease: 'power3.out' });

    magneticBtn.addEventListener('pointermove', function (e) {
      var rect = magneticBtn.getBoundingClientRect();
      var dx = e.clientX - (rect.left + rect.width / 2);
      var dy = e.clientY - (rect.top + rect.height / 2);
      magX(dx * 0.22);
      magY(dy * 0.22);
    });

    magneticBtn.addEventListener('pointerleave', function () {
      magX(0);
      magY(0);
    });
  }

  // Scene 3: Route scene (path draw + dot travel + contours)
  var routePath = document.querySelector('[data-route-path]');
  var routeDot = document.querySelector('[data-route-dot]');
  var contourLines = gsap.utils.toArray('.contour-line');
  var stopNodes = gsap.utils.toArray('[data-route-stop]');
  var stopCards = gsap.utils.toArray('[data-stop-card]');
  var stopThresholds = [0, 0.23, 0.5, 0.77, 0.96];

  function updateRouteState(p, pathLen) {
    if (routeDot && routePath) {
      var pt = routePath.getPointAtLength(Math.max(0, Math.min(1, p)) * pathLen);
      routeDot.setAttribute('cx', pt.x.toFixed(2));
      routeDot.setAttribute('cy', pt.y.toFixed(2));
    }
    for (var i = 0; i < stopThresholds.length; i++) {
      var reached = p >= stopThresholds[i] - 0.02;
      if (stopNodes[i]) {
        stopNodes[i].classList.toggle('is-active', reached);
      }
      if (stopCards[i]) {
        stopCards[i].classList.toggle('is-active', reached);
      }
    }
  }

  var mm = gsap.matchMedia();

  contourLines.forEach(function (path) {
    var cLen = path.getTotalLength();
    gsap.set(path, { strokeDasharray: cLen, strokeDashoffset: cLen });
  });

  if (routePath && typeof routePath.getTotalLength === 'function') {
    var pathLen = routePath.getTotalLength();
    gsap.set(routePath, { strokeDasharray: pathLen, strokeDashoffset: pathLen });

    mm.add('(min-width: 768px)', function () {
      var routeTl = gsap.timeline({
        scrollTrigger: {
          trigger: '#route',
          start: 'top top',
          end: '+=150%',
          pin: true,
          scrub: 1,
          anticipatePin: 1,
          onUpdate: function (self) {
            updateRouteState(self.progress, pathLen);
          },
          onLeave: function () {
            updateRouteState(1, pathLen);
          },
          onLeaveBack: function () {
            updateRouteState(0, pathLen);
          }
        }
      });

      routeTl
        .to(routePath, { strokeDashoffset: 0, ease: 'none', duration: 1 }, 0)
        .to(
          contourLines,
          {
            strokeDashoffset: 0,
            ease: 'none',
            stagger: 0.06,
            duration: 0.85
          },
          0
        );
    });

    mm.add('(max-width: 767px)', function () {
      var mobileRouteTl = gsap.timeline({
        scrollTrigger: {
          trigger: '#route',
          start: 'top 78%',
          end: 'bottom 40%',
          scrub: 1,
          onUpdate: function (self) {
            updateRouteState(self.progress, pathLen);
          },
          onLeave: function () {
            updateRouteState(1, pathLen);
          },
          onLeaveBack: function () {
            updateRouteState(0, pathLen);
          }
        }
      });

      mobileRouteTl
        .to(routePath, { strokeDashoffset: 0, ease: 'none', duration: 1 }, 0)
        .to(
          contourLines,
          {
            strokeDashoffset: 0,
            ease: 'none',
            stagger: 0.06,
            duration: 0.85
          },
          0
        );
    });
  }

  // Scene 4: Highlights via gsap.matchMedia()

  mm.add('(min-width: 768px)', function () {
    isMobileView = false;
    var section = document.querySelector('#highlights');
    var track = document.querySelector('.highlights-track');
    var panels = gsap.utils.toArray('.panel');
    var progressFill = document.querySelector('.highlights-progress-fill');
    if (!section || !track || panels.length === 0) {
      return;
    }

    var getScrollAmount = function () {
      return -(track.scrollWidth - window.innerWidth);
    };

    var horizSt = null;
    var horizTween = gsap.to(track, {
      x: getScrollAmount,
      ease: 'none',
      scrollTrigger: {
        trigger: section,
        pin: true,
        scrub: 1.2,
        start: 'top top',
        end: function () {
          return '+=' + (track.scrollWidth - window.innerWidth);
        },
        snap: {
          snapTo: 1 / (panels.length - 1),
          duration: 0.6,
          delay: 0.08,
          ease: 'power2.inOut'
        },
        invalidateOnRefresh: true,
        anticipatePin: 1,
        onUpdate: function (self) {
          if (progressFill) {
            gsap.set(progressFill, { scaleX: Math.max(0.05, self.progress) });
          }
        }
      }
    });
    horizSt = horizTween.scrollTrigger;

    // Keyboard Left/Right arrow navigation while highlights is pinned
    function onKeyDown(e) {
      if (!horizSt || !horizSt.isActive) {
        return;
      }
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') {
        return;
      }
      var tag = document.activeElement ? document.activeElement.tagName : '';
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
        return;
      }

      e.preventDefault();
      var step = 1 / (panels.length - 1);
      var currentIdx = Math.round(horizSt.progress / step);
      var nextIdx = e.key === 'ArrowRight'
        ? Math.min(panels.length - 1, currentIdx + 1)
        : Math.max(0, currentIdx - 1);
      var targetY = horizSt.start + (horizSt.end - horizSt.start) * (nextIdx * step);

      if (lenis) {
        lenis.scrollTo(targetY, { duration: 0.7 });
      } else {
        window.scrollTo({ top: targetY, behavior: 'smooth' });
      }
    }

    document.addEventListener('keydown', onKeyDown);

    panels.forEach(function (panel, idx) {
      var media = panel.querySelector('.panel-media');
      var img = panel.querySelector('.panel-media img');
      var outline = panel.querySelector('.panel-outline');
      var lines = panel.querySelectorAll('.line-inner');

      // Circle-to-full clip-path reveal (the sun motif opening each photo)
      gsap.fromTo(
        media,
        { clipPath: idx === 0 ? 'circle(16% at 50% 50%)' : 'circle(12% at 50% 50%)' },
        {
          clipPath: 'circle(150% at 50% 50%)',
          ease: 'none',
          scrollTrigger: idx === 0
            ? {
                trigger: section,
                start: 'top 80%',
                end: 'top top',
                scrub: 1
              }
            : {
                trigger: panel,
                containerAnimation: horizTween,
                start: 'left 92%',
                end: 'left 18%',
                scrub: 1
              }
        }
      );

      // Photo scale 1.25 -> 1 and opposite horizontal parallax
      gsap.fromTo(
        img,
        { scale: 1.25, xPercent: 5 },
        {
          scale: 1,
          xPercent: -5,
          ease: 'none',
          scrollTrigger: idx === 0
            ? {
                trigger: section,
                start: 'top bottom',
                end: '+=100%',
                scrub: 1
              }
            : {
                trigger: panel,
                containerAnimation: horizTween,
                start: 'left right',
                end: 'right left',
                scrub: 1
              }
        }
      );

      // Huge outlined place name at a different speed
      if (outline) {
        gsap.fromTo(
          outline,
          { xPercent: 20 },
          {
            xPercent: -20,
            ease: 'none',
            scrollTrigger: idx === 0
              ? {
                  trigger: section,
                  start: 'top bottom',
                  end: '+=120%',
                  scrub: 1
                }
              : {
                  trigger: panel,
                  containerAnimation: horizTween,
                  start: 'left right',
                  end: 'right left',
                  scrub: 1
                }
          }
        );
      }

      // Line-by-line mask reveal when panel is ~60% in view
      if (lines.length) {
        gsap.fromTo(
          lines,
          { yPercent: 110 },
          {
            yPercent: 0,
            duration: 0.75,
            stagger: 0.1,
            ease: 'power3.out',
            scrollTrigger: idx === 0
              ? {
                  trigger: section,
                  start: 'top 45%',
                  toggleActions: 'play none none reverse'
                }
              : {
                  trigger: panel,
                  containerAnimation: horizTween,
                  start: 'left 45%',
                  toggleActions: 'play none none reverse'
                }
          }
        );
      }
    });

    return function () {
      document.removeEventListener('keydown', onKeyDown);
    };
  });

  // Mobile (< 768px): vertical stack, NO horizontal pin
  mm.add('(max-width: 767px)', function () {
    isMobileView = true;
    gsap.utils.toArray('.panel').forEach(function (panel) {
      var media = panel.querySelector('.panel-media');
      var img = panel.querySelector('.panel-media img');
      var outline = panel.querySelector('.panel-outline');
      var lines = panel.querySelectorAll('.line-inner');

      gsap.fromTo(
        media,
        { clipPath: 'circle(16% at 50% 50%)' },
        {
          clipPath: 'circle(150% at 50% 50%)',
          ease: 'none',
          scrollTrigger: {
            trigger: panel,
            start: 'top 90%',
            end: 'top 20%',
            scrub: 1
          }
        }
      );

      gsap.fromTo(
        img,
        { scale: 1.22, yPercent: -4 },
        {
          scale: 1,
          yPercent: 4,
          ease: 'none',
          scrollTrigger: {
            trigger: panel,
            start: 'top bottom',
            end: 'bottom top',
            scrub: 1
          }
        }
      );

      if (outline) {
        gsap.fromTo(
          outline,
          { xPercent: -8 },
          {
            xPercent: 8,
            ease: 'none',
            scrollTrigger: {
              trigger: panel,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 1
            }
          }
        );
      }

      if (lines.length) {
        gsap.fromTo(
          lines,
          { yPercent: 108 },
          {
            yPercent: 0,
            duration: 0.7,
            stagger: 0.08,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: panel,
              start: 'top 62%',
              toggleActions: 'play none none reverse'
            }
          }
        );
      }
    });
  });

  // Scene 5: Practical tip (circular wipe from sun position into paper + word-by-word opacity)
  var tipWords = gsap.utils.toArray('.tip-statement .word');
  var tipItems = gsap.utils.toArray('.tip-list li');

  gsap.fromTo(
    '.tip-paper',
    { clipPath: 'circle(0% at 50% 24%)' },
    {
      clipPath: 'circle(150% at 50% 50%)',
      ease: 'none',
      scrollTrigger: {
        trigger: '#tip',
        start: 'top 85%',
        end: 'top 15%',
        scrub: 1
      }
    }
  );

  var tipTl = gsap.timeline({
    scrollTrigger: {
      trigger: '#tip',
      start: 'top top',
      end: '+=130%',
      pin: true,
      scrub: 1,
      anticipatePin: 1
    }
  });

  if (tipWords.length) {
    tipTl.to(tipWords, {
      opacity: 1,
      stagger: 0.08,
      duration: 0.6,
      ease: 'none'
    });
  }

  if (tipItems.length) {
    gsap.set(tipItems, { opacity: 0, y: 24 });
    tipTl.to(
      tipItems,
      {
        opacity: 1,
        y: 0,
        stagger: 0.12,
        duration: 0.45,
        ease: 'power2.out'
      },
      '>-0.1'
    );
  }

  // Scene 6: Footer — wordmark slides up + terracotta sun sinks behind the footer edge
  gsap.fromTo(
    '.footer-wordmark',
    { yPercent: 60 },
    {
      yPercent: 0,
      ease: 'none',
      scrollTrigger: {
        trigger: '.site-footer',
        start: 'top 85%',
        end: 'bottom bottom',
        scrub: 1
      }
    }
  );

  gsap.fromTo(
    '[data-footer-sun]',
    { yPercent: -48 },
    {
      yPercent: 48,
      ease: 'none',
      scrollTrigger: {
        trigger: '.site-footer',
        start: 'top bottom',
        end: 'bottom bottom',
        scrub: 1
      }
    }
  );
})();
