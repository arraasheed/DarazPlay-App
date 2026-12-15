/* ---------------------------------------------------------------------------
 * DarazPlay offline demo runtime
 * ---------------------------------------------------------------------------
 * The capture is a hydrated Angular 21 DOM with every script stripped, so the
 * page keeps its exact markup and CSS but loses three behaviours that were
 * supplied by JavaScript on the live site:
 *
 *   1. root font sizing  — 1rem = innerWidth / 150 (the whole desktop layout is
 *                           one fluid scale; without it everything collapses)
 *   2. the announcement carousel (Swiper web component: swiper-container +
 *                           10 swiper-slide children, init="false" in the DOM)
 *   3. the third-party chat widget button styling (its CSS came from
 *                           widget-cs002.icxglobal.ai, which is not mirrored)
 *
 * This file restores all three in ~150 lines of vanilla JS and nothing else.
 * It is the only script the demo pages load.
 * ------------------------------------------------------------------------- */
(function () {
  'use strict';

  /* ---------------------------------------------------------------------
   * 1. root font sizing — mirrors the live app's scale() routine
   * ------------------------------------------------------------------- */
  /*
   * Live desktop root size is a constant 3.75px (the desktop UI is built on a
   * 562.5px design unit, and the content column itself is capped at 1200px), so
   * the demo keeps it fixed instead of deriving it from the window width —
   * deriving it turns the 30px announcement bar into a 100px one at 1920.
   */
  var DESKTOP_ROOT_PX = 3.75;

  function syncScale() {
    var d = document.documentElement;
    d.classList.add('is-desktop');
    d.classList.remove('is-mobile');
    d.style.setProperty('--is-desktop', '1');
    d.style.setProperty('--is-mobile', '0');
    d.style.setProperty('--dvh', window.innerHeight + 'px');
    d.style.fontSize = DESKTOP_ROOT_PX + 'px';
  }

  syncScale();
  window.addEventListener('resize', syncScale, { passive: true });
  window.addEventListener('orientationchange', syncScale, { passive: true });

  /* ---------------------------------------------------------------------
   * 2. Swiper shim — the announcement banner carousel
   * ------------------------------------------------------------------- */
  var AUTOPLAY_MS = 5000;

  function setupCarousel(container) {
    var slides = [];
    for (var i = 0; i < container.children.length; i++) {
      var el = container.children[i];
      if (el.tagName === 'SWIPER-SLIDE') slides.push(el);
    }
    if (slides.length < 2) return;

    container.style.display = 'block';
    container.style.position = 'relative';
    container.style.overflow = 'hidden';
    container.style.width = '100%';

    var track = document.createElement('div');
    track.className = 'swiper-wrapper';
    track.style.cssText =
      'display:flex;width:100%;align-items:stretch;transition:transform .45s cubic-bezier(.4,0,.2,1);' +
      'will-change:transform;backface-visibility:hidden;';

    for (var s = 0; s < slides.length; s++) {
      var slide = slides[s];
      slide.style.marginRight = '0';
      slide.style.boxSizing = 'border-box';
      slide.removeAttribute('aria-hidden');
      track.appendChild(slide);
    }
    container.appendChild(track);

    var carousel = container.closest('.carousel') || container.parentElement;
    var bullets = carousel ? Array.prototype.slice.call(
      carousel.querySelectorAll('.carousel__pagination')
    ) : [];
    var prevBtn = carousel ? carousel.querySelector('.carousel__arrow--prev') : null;
    var nextBtn = carousel ? carousel.querySelector('.carousel__arrow--next') : null;

    var index = 0;
    var timer = null;
    var filmstrip = false;

    /* live behaviour: >=1200px the banners keep their own aspect ratio at a
       fixed 80rem height and scroll as a filmstrip; below that one slide fills
       the column with the 750/320 banner ratio. */
    function layout() {
      var w = container.clientWidth || 1;
      filmstrip = w >= 1180;
      if (filmstrip) {
        container.style.height = (80 * 3.75) + 'px';
        track.style.height = '100%';
        for (var i = 0; i < slides.length; i++) {
          var sl = slides[i];
          sl.style.flex = '0 0 auto';
          sl.style.width = 'auto';
          sl.style.height = '100%';
          sl.style.marginRight = '12px';
          var img = sl.querySelector('img');
          if (img) {
            img.style.width = 'auto';
            img.style.maxWidth = 'none';
            img.style.height = '100%';
            img.style.aspectRatio = 'auto';
            img.style.objectFit = 'contain';
          }
        }
        track.style.width = 'auto';
      } else {
        container.style.height = '';
        track.style.height = '';
        for (var j = 0; j < slides.length; j++) {
          var sl2 = slides[j];
          sl2.style.flex = '0 0 100%';
          sl2.style.width = '100%';
          sl2.style.height = 'auto';
          sl2.style.marginRight = '0';
          var img2 = sl2.querySelector('img');
          if (img2) {
            img2.style.width = '100%';
            img2.style.maxWidth = '';
            img2.style.height = 'auto';
            img2.style.aspectRatio = '750 / 320';
            img2.style.objectFit = 'cover';
          }
        }
        track.style.width = '100%';
      }
      paint();
    }

    function paint() {
      var offset = filmstrip ? slides[index].offsetLeft : index * container.clientWidth;
      track.style.transform = 'translate3d(' + -offset + 'px,0,0)';
      for (var b = 0; b < bullets.length; b++) {
        var on = b === index;
        bullets[b].classList.toggle('carousel__pagination-line--active', on);
        bullets[b].setAttribute('aria-current', on ? 'true' : 'false');
      }
      for (var k = 0; k < slides.length; k++) {
        slides[k].setAttribute('aria-hidden', k === index ? 'false' : 'true');
      }
      container.setAttribute('data-active-index', String(index));
    }

    function go(i) {
      index = (i + slides.length) % slides.length;
      paint();
    }

    function play() {
      stop();
      timer = window.setInterval(function () { go(index + 1); }, AUTOPLAY_MS);
    }
    function stop() {
      if (timer) { window.clearInterval(timer); timer = null; }
    }

    if (prevBtn) prevBtn.addEventListener('click', function () { go(index - 1); play(); });
    if (nextBtn) nextBtn.addEventListener('click', function () { go(index + 1); play(); });
    for (var b2 = 0; b2 < bullets.length; b2++) {
      (function (n) {
        bullets[n].style.cursor = 'pointer';
        bullets[n].addEventListener('click', function () { go(n); play(); });
      })(b2);
    }

    /* drag / swipe */
    var startX = null;
    var dx = 0;
    container.addEventListener('pointerdown', function (e) {
      startX = e.clientX; dx = 0; stop();
      track.style.transition = 'none';
    });
    container.addEventListener('pointermove', function (e) {
      if (startX === null) return;
      dx = e.clientX - startX;
      var pct = (-index * 100) + (dx / container.clientWidth) * 100;
      track.style.transform = 'translate3d(' + pct + '%,0,0)';
    });
    function endDrag() {
      if (startX === null) return;
      track.style.transition = '';
      var threshold = Math.min(80, container.clientWidth * 0.15);
      if (dx > threshold) go(index - 1);
      else if (dx < -threshold) go(index + 1);
      else paint();
      startX = null; dx = 0;
      play();
    }
    container.addEventListener('pointerup', endDrag);
    container.addEventListener('pointercancel', endDrag);
    container.addEventListener('pointerleave', function () { if (startX !== null) endDrag(); });

    container.addEventListener('mouseenter', stop);
    container.addEventListener('mouseleave', play);

    paint();
    play();
  }

  function initCarousels() {
    var nodes = document.querySelectorAll('swiper-container');
    for (var i = 0; i < nodes.length; i++) setupCarousel(nodes[i]);
  }

  /* ---------------------------------------------------------------------
   * 3. chat widget button (third-party CSS is not mirrored)
   * ------------------------------------------------------------------- */
  function fixChatWidget() {
    var btn = document.getElementById('cxgenie-chat-button');
    if (!btn) return;
    btn.setAttribute('style', [
      'position:fixed', 'right:40px', 'bottom:40px', 'width:60px', 'height:60px',
      'border-radius:100%', 'background:#2b7d2c', 'display:flex',
      'align-items:center', 'justify-content:center', 'z-index:9999',
      'cursor:pointer', 'box-shadow:0 6px 18px rgba(0,0,0,.28)',
      'transition:transform .18s ease'
    ].join(';'));
    btn.style.transform = 'translateZ(0)';
    var img = btn.querySelector('img');
    if (img) img.setAttribute('style', 'width:100%;height:100%;border-radius:100%;object-fit:cover');

    var panel = null;
    btn.addEventListener('mouseenter', function () { btn.style.transform = 'scale(1.06)'; });
    btn.addEventListener('mouseleave', function () { btn.style.transform = 'scale(1)'; });
    btn.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
      if (!panel) {
        panel = document.createElement('div');
        panel.id = 'dp-demo-chat';
        panel.setAttribute('style', [
          'position:fixed', 'right:40px', 'bottom:112px', 'width:300px',
          'background:#ffffff', 'border-radius:12px', 'overflow:hidden',
          'box-shadow:0 18px 48px rgba(0,0,0,.28)', 'z-index:9999',
          'font:14px/1.5 "Helvetica Neue",Arial,sans-serif', 'color:#1f2937'
        ].join(';'));
        panel.innerHTML =
          '<div style="background:#2b7d2c;color:#fff;padding:12px 16px;font-weight:700">' +
          'ডেমো সাপোর্ট</div>' +
          '<div style="padding:16px">লাইভ চ্যাট উইজেট (cxgenie) তৃতীয় পক্ষের সার্ভিস, ' +
          'তাই অফলাইন ডেমোতে বন্ধ আছে। বাকি সব পেজ লোকাল কপি থেকে চলছে।</div>' +
          '<div style="padding:0 16px 16px"><button type="button" style="width:100%;' +
          'padding:9px;border:0;border-radius:8px;background:#147b44;color:#fff;' +
          'font:inherit;font-weight:700;cursor:pointer">বন্ধ করুন</button></div>';
        document.body.appendChild(panel);
        panel.querySelector('button').addEventListener('click', function () {
          panel.remove();
          panel = null;
        });
      } else {
        panel.remove();
        panel = null;
      }
    });
  }

  /* ---------------------------------------------------------------------
   * 4. leftover third-party nodes (analytics iframes, dead wrappers)
   * ------------------------------------------------------------------- */
  function cleanJunk() {
    var junk = document.querySelectorAll(
      'iframe[src*="facebook.com"], iframe[src*="doubleclick"], iframe[src*="googletagmanager"],' +
      ' iframe[src*="hotjar"], .cxgenie-chat-window, #cxgenie-chat-window,' +
      ' script[src^="http"], noscript'
    );
    for (var i = 0; i < junk.length; i++) junk[i].remove();
  }

  /* ---------------------------------------------------------------------
   * 5. in-page navigation: routes belong to the local server
   * ------------------------------------------------------------------- */
  function initNav() {
    document.addEventListener('click', function (e) {
      var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
      if (!a) return;
      var href = a.getAttribute('href') || '';
      if (!href || href.charAt(0) === '#') return;
      if (/^(javascript|mailto|tel):/i.test(href)) return;
      if (a.target === '_blank' || a.hasAttribute('download')) return;
      if (/^https?:/i.test(href)) return; /* social / partner links stay external */
      e.preventDefault();
      window.location.href = href;
    }, false);
  }

  function boot() {
    cleanJunk();
    initCarousels();
    fixChatWidget();
    initNav();
    if (document.body) document.body.style.fontSize = '16px';
    document.documentElement.setAttribute('data-demo-ready', '1');
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
