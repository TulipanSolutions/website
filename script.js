// Tulipan Solutions — site behavior
(function () {
  // Home page: floating header appears once the masthead has scrolled away
  var mast = document.querySelector('.masthead'), floating = document.querySelector('.site-header.floating');
  if (mast && floating) {
    var logo = mast.querySelector('.logo-big');
    var onScroll = function () {
      // slide the bar in as soon as the big logo starts to leave the viewport
      var past = window.scrollY > (logo ? logo.offsetTop : mast.offsetTop) + 2;
      floating.classList.toggle('show', past);
      floating.setAttribute('aria-hidden', past ? 'false' : 'true');
      if (!past) { floating.querySelector('.nav').classList.remove('open'); }
    };
    window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
  }

  // Mobile nav
  var toggle = document.querySelector('.nav-toggle');
  var nav = document.querySelector('.nav');
  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  }

  // Audience / skill selector (buttons on desktop, dropdowns on mobile)
  var btns = document.querySelectorAll('.seg, .chip');
  var panels = document.querySelectorAll('.panel');
  var dds = document.querySelectorAll('select.dd');
  var AUD = ['gov', 'util', 'edu', 'npo', 'avi', 'priv'];
  function choose(k, scroll) {
    var isAud = AUD.indexOf(k) > -1;
    btns.forEach(function (x) { x.classList.toggle('active', x.getAttribute('data-key') === k); });
    panels.forEach(function (p) { p.classList.toggle('show', p.getAttribute('data-panel') === k); });
    document.querySelectorAll('.sel-col').forEach(function (c) {
      c.classList.toggle('picked', c.classList.contains(isAud ? 'aud' : 'skl'));
    });
    dds.forEach(function (d) {
      var mine = d.getAttribute('data-type') === (isAud ? 'aud' : 'skl');
      d.value = mine ? k : '';
    });
    var panel = document.querySelector('.panel.show');
    if (scroll && panel && window.innerWidth < 900) {
      panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }
  btns.forEach(function (b) {
    b.addEventListener('click', function () { choose(b.getAttribute('data-key'), true); });
  });
  dds.forEach(function (d) {
    d.addEventListener('change', function () { if (d.value) choose(d.value, true); });
  });

  // Hero photo slideshow
  var hs = document.querySelector('.hero-slides');
  if (hs) {
    var slides = hs.querySelectorAll('.slide'), dots = hs.querySelector('.dots'), cur = 0, timer = null;
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    slides.forEach(function (_, i) {
      var d = document.createElement('button'); d.setAttribute('role', 'tab'); d.setAttribute('aria-label', 'Photo ' + (i + 1));
      d.addEventListener('click', function () { go(i); restart(); }); dots.appendChild(d);
    });
    function go(n) {
      cur = (n + slides.length) % slides.length;
      slides.forEach(function (sl, i) { sl.classList.toggle('on', i === cur); });
      dots.querySelectorAll('button').forEach(function (d, i) { d.setAttribute('aria-selected', i === cur ? 'true' : 'false'); });
    }
    function start() { if (!reduce && !timer) timer = setInterval(function () { go(cur + 1); }, 5500); }
    function stop() { clearInterval(timer); timer = null; }
    function restart() { stop(); start(); }
    hs.querySelector('.prev').addEventListener('click', function () { go(cur - 1); restart(); });
    hs.querySelector('.next').addEventListener('click', function () { go(cur + 1); restart(); });
    hs.addEventListener('mouseenter', stop); hs.addEventListener('mouseleave', start);
    hs.addEventListener('focusin', stop); hs.addEventListener('focusout', start);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (e) { e[0].isIntersecting ? start() : stop(); }, { threshold: .3 }).observe(hs);
    } else { start(); }
    go(0);
  }

  // Logo carousels: duplicate the track contents once so the loop is seamless on mobile
  document.querySelectorAll('[data-marquee] .track').forEach(function (t) {
    var items = Array.prototype.slice.call(t.children);
    items.forEach(function (el) { var c = el.cloneNode(true); c.setAttribute('aria-hidden', 'true'); c.setAttribute('tabindex', '-1'); c.classList.add('dup'); t.appendChild(c); });
    t.parentNode.style.setProperty('--marquee-dur', Math.max(18, items.length * 5) + 's');
  });

  // Team bio popouts
  var modal = document.getElementById('modal');
  if (modal) {
    var body = document.body, lastFocus = null;
    function openBio(id) {
      var t = document.getElementById(id); if (!t) return;
      document.getElementById('modal-name').textContent = t.getAttribute('data-name');
      document.getElementById('modal-role').textContent = t.getAttribute('data-role');
      var img = document.getElementById('modal-photo');
      img.src = t.getAttribute('data-photo'); img.alt = t.getAttribute('data-name');
      var b = document.getElementById('modal-body'); b.innerHTML = ''; b.appendChild(t.content.cloneNode(true));
      lastFocus = document.activeElement;
      modal.hidden = false; body.classList.add('modal-open');
      modal.querySelector('.modal').scrollTop = 0;
      document.getElementById('modal-close').focus();
    }
    function closeBio() {
      modal.hidden = true; body.classList.remove('modal-open');
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    }
    document.querySelectorAll('.member .more').forEach(function (btn) {
      btn.addEventListener('click', function () { openBio(btn.getAttribute('data-bio')); });
    });
    document.getElementById('modal-close').addEventListener('click', closeBio);
    modal.addEventListener('click', function (e) { if (e.target === modal) closeBio(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !modal.hidden) closeBio(); });
  }

  // Contact form (Netlify Forms, AJAX submit)
  var f = document.getElementById('contact-form');
  if (f) {
    if (location.search.indexOf('sent=1') > -1) {
      document.getElementById('form-wrap').style.display = 'none';
      document.getElementById('thanks').style.display = '';
    }
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var data = new URLSearchParams(new FormData(f)).toString();
      fetch('/', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: data })
        .then(function (r) {
          if (!r.ok) throw 0;
          document.getElementById('form-wrap').style.display = 'none';
          document.getElementById('thanks').style.display = '';
          f.reset();
        })
        .catch(function () {
          alert('The form could not be sent from this host. Please email chris@tulipansolutions.com or ramsey@tulipansolutions.com directly.');
        });
    });
    var again = document.getElementById('send-another');
    if (again) again.addEventListener('click', function () {
      document.getElementById('thanks').style.display = 'none';
      document.getElementById('form-wrap').style.display = '';
    });
  }
})();
