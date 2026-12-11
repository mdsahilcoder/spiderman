(function(){
  'use strict';
  var reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var header = document.getElementById('header');
  var strand = document.getElementById('strand');
  var btn = document.getElementById('menuBtn');
  var nav = document.getElementById('nav');
  var menuClose = document.getElementById('menuClose');
  var transitionLayer = document.getElementById('webTransition');
  var menuLinks = nav ? nav.querySelectorAll('a[href^="#"]') : [];
  var transitionBusy = false;

  function setMenu(open, returnFocus){
    if(!nav || !btn) return;
    nav.classList.toggle('open', !!open);
    if(header) header.classList.toggle('menu-open', !!open);
    btn.setAttribute('aria-expanded', String(!!open));
    btn.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
    nav.setAttribute('aria-hidden', String(!open));
    document.body.style.overflow = open ? 'hidden' : '';
    if(open){
      var firstLink = nav.querySelector('.menu-links a');
      if(firstLink) firstLink.focus({preventScroll:true});
    } else if(returnFocus){
      btn.focus({preventScroll:true});
    }
  }

  // Intro loader: skip the artificial wait when reduced motion is requested.
  var intro = document.getElementById('introLoader');
  var loadBar = document.getElementById('loaderBar');
  var loadPercent = document.getElementById('loaderPercent');
  function finishIntro(){
    if(!intro) return;
    intro.classList.add('is-done');
    document.body.classList.remove('is-loading');
    window.setTimeout(function(){ if(intro.parentNode) intro.remove(); }, reduce ? 0 : 1000);
  }
  document.body.classList.add('is-loading');
  if(reduce){
    if(loadBar) loadBar.style.width = '100%';
    if(loadPercent) loadPercent.textContent = '100%';
    finishIntro();
  } else if(intro && loadBar && loadPercent){
    var progress = 0;
    var loadingTimer = window.setInterval(function(){
      progress = Math.min(progress + (progress < 70 ? 4 : 2), 100);
      loadBar.style.width = progress + '%';
      loadPercent.textContent = progress + '%';
      if(progress >= 100){
        window.clearInterval(loadingTimer);
        window.setTimeout(finishIntro, 220);
      }
    }, 42);
  } else {
    document.body.classList.remove('is-loading');
  }

  function replayAboutSignature(){
    var signature = document.getElementById('signature');
    if(!signature) return;
    var signatureText = signature.querySelector('text');
    var signatureLine = signature.querySelector('path');
    signature.classList.add('in');

    // Remove the animation class, reset BOTH strokes, force a reflow,
    // then add the class again so every menu click starts from frame zero.
    signature.classList.remove('is-visible');
    if(signatureText){
      signatureText.style.animation = 'none';
      signatureText.style.strokeDasharray = '520';
      signatureText.style.strokeDashoffset = '520';
      signatureText.style.fill = 'none';
    }
    if(signatureLine){
      signatureLine.style.animation = 'none';
      signatureLine.style.strokeDasharray = '260';
      signatureLine.style.strokeDashoffset = '260';
    }
    void signature.offsetWidth;
    if(signatureText) signatureText.style.removeProperty('animation');
    if(signatureLine) signatureLine.style.removeProperty('animation');
    signature.classList.add('is-visible');
  }

  function scrollToSection(target){
    if(!target) return;
    // Reveal the destination before measuring it, and restore focus if the
    // navigation panel was the source of the click.
    target.querySelectorAll('.rv').forEach(function(item){ item.classList.add('in'); });
    // Replay the handwritten signature on every About navigation.
    if(target.id === 'about' || target.id === 'signature') replayAboutSignature();
    var menuWasOpen = !!(nav && nav.classList.contains('open'));
    setMenu(false, menuWasOpen);
    // Wait for the unlocked layout to settle, then align the section below
    // the fixed header. Avoid a delayed second scroll that could interrupt
    // someone who starts scrolling immediately after navigation.
    window.requestAnimationFrame(function(){
      window.requestAnimationFrame(function(){
        var headerHeight = header ? header.getBoundingClientRect().height : 0;
        var targetTop = target.getBoundingClientRect().top + window.pageYOffset;
        window.scrollTo({top: Math.max(0, targetTop - headerHeight - 12), behavior: 'auto'});
      });
    });
  }

  function webNavigate(target){
    if(!target) return;
    if(transitionBusy) return;
    if(!transitionLayer){
      scrollToSection(target);
      return;
    }
    transitionBusy = true;
    transitionLayer.classList.remove('active');
    void transitionLayer.offsetWidth;
    transitionLayer.classList.add('active');
    window.setTimeout(function(){
      scrollToSection(target);
      window.setTimeout(function(){
        transitionLayer.classList.remove('active');
        window.setTimeout(function(){ transitionBusy = false; }, 180);
      }, reduce ? 120 : 620);
    }, reduce ? 0 : 760);
  }

  document.querySelectorAll('a[href^="#"]').forEach(function(link){
    link.addEventListener('click', function(event){
      var href = link.getAttribute('href');
      if(!href || href === '#') return;
      var target;
      try { target = document.querySelector(href); } catch(err) { return; }
      if(!target) return;
      event.preventDefault();
      if(href === '#home' && window.scrollY < 20){
        setMenu(false, false);
        return;
      }
      if(window.location.hash !== href) history.pushState(null, '', href);
      webNavigate(target);
    });
  });

  window.addEventListener('popstate', function(){
    var target = document.getElementById((window.location.hash || '#home').slice(1));
    if(target){
      setMenu(false, false);
      scrollToSection(target);
    }
  });

  if(menuClose) menuClose.addEventListener('click', function(){ setMenu(false, true); });
  if(btn) btn.addEventListener('click', function(){ setMenu(!nav.classList.contains('open'), false); });
  document.addEventListener('click', function(e){
    if(nav && btn && nav.classList.contains('open') && !nav.contains(e.target) && !btn.contains(e.target)){
      setMenu(false, false);
    }
  });
  document.addEventListener('keydown', function(e){
    if(e.key === 'Escape' && nav && nav.classList.contains('open')) setMenu(false, true);
  });

  // Draw the About signature on first view; navigation replays it each time.
  var signature = document.getElementById('signature');
  if(signature){
    if('IntersectionObserver' in window){
      var signatureObserver = new IntersectionObserver(function(entries){
        entries.forEach(function(entry){
          if(entry.isIntersecting){
            replayAboutSignature();
            signatureObserver.disconnect();
          }
        });
      }, {threshold:.25});
      signatureObserver.observe(signature);
    } else replayAboutSignature();
  }

  // Scroll effects.
  var tl = document.getElementById('timeline');
  var tfill = document.getElementById('tfill');
  function onScroll(){
    var h = document.documentElement;
    var p = h.scrollTop / (h.scrollHeight - h.clientHeight || 1);
    if(strand) strand.style.transform = 'scaleX(' + p + ')';
    if(header) header.classList.toggle('scrolled', h.scrollTop > 40);
    if(tl && tfill){
      var r = tl.getBoundingClientRect(), vh = window.innerHeight;
      var f = Math.min(Math.max((vh * .6 - r.top) / (r.height || 1), 0), 1);
      tfill.style.height = (f * Math.max(r.height - 12, 0)) + 'px';
    }
  }
  window.addEventListener('scroll', onScroll, {passive:true});
  window.addEventListener('resize', onScroll);
  onScroll();

  // Reveal content, with a visible fallback for browsers without IntersectionObserver.
  var revealItems = document.querySelectorAll('.rv');
  if('IntersectionObserver' in window){
    var io = new IntersectionObserver(function(entries){
      entries.forEach(function(entry){
        if(entry.isIntersecting){
          entry.target.classList.add('in');
          io.unobserve(entry.target);
        }
      });
    }, {threshold:.15});
    revealItems.forEach(function(el,i){
      el.style.transitionDelay = ((i % 4) * 80) + 'ms';
      io.observe(el);
    });
  } else revealItems.forEach(function(el){ el.classList.add('in'); });

  // After a reveal finishes, drop the .rv transition (it was overriding card/skill hover transitions and delaying them).
  document.addEventListener('transitionend', function(e){
    var t = e.target;
    if(t && t.classList && t.classList.contains('rv') && t.classList.contains('in') && e.propertyName === 'opacity'){
      t.classList.remove('rv'); t.style.transitionDelay = '';
    }
  });

  // Active navigation link.
  var links = document.querySelectorAll('.nav a');
  if('IntersectionObserver' in window){
    var so = new IntersectionObserver(function(entries){
      entries.forEach(function(entry){
        if(entry.isIntersecting){
          links.forEach(function(link){
            link.classList.toggle('active', link.getAttribute('href') === '#' + entry.target.id);
          });
        }
      });
    }, {rootMargin:'-45% 0px -50% 0px'});
    document.querySelectorAll('main section[id]').forEach(function(section){ so.observe(section); });
  }

  // Count-up stats.
  document.querySelectorAll('[data-count]').forEach(function(el){
    var total = Number(el.dataset.count) || 0;
    if(reduce){ el.textContent = String(total).padStart(2, '0'); return; }
    var current = 0;
    window.setTimeout(function(){
      var interval = window.setInterval(function(){
        current++;
        el.textContent = String(current).padStart(2, '0');
        if(current >= total) window.clearInterval(interval);
      }, 280);
    }, 1900);
  });

  // Typed roles.
  var words = ['Web developer','Python learner','Game builder','Problem solver'];
  var typed = document.getElementById('typed');
  if(typed){
    if(reduce) typed.textContent = words[0];
    else {
      var wordIndex = 0, charIndex = 0, deleting = false;
      (function tick(){
        var word = words[wordIndex];
        typed.textContent = word.slice(0, charIndex);
        if(!deleting && charIndex === word.length){ deleting = true; return window.setTimeout(tick, 1400); }
        if(deleting && charIndex === 0){ deleting = false; wordIndex = (wordIndex + 1) % words.length; return window.setTimeout(tick, 300); }
        charIndex += deleting ? -1 : 1;
        window.setTimeout(tick, deleting ? 40 : 80);
      })();
    }
  }

  // 3D tilt, only on devices with a hover-capable pointer.
  var card = document.getElementById('tilt');
  var art = card && card.parentElement;
  if(card) card.addEventListener('animationend', function(e){
    if(e.target === card){ card.style.animation = 'none'; card.style.opacity = '1'; }
  });
  if(card && art && !reduce && window.matchMedia && window.matchMedia('(hover:hover)').matches){
    art.addEventListener('mousemove', function(e){
      var r = card.getBoundingClientRect();
      if(!r.width || !r.height) return;
      var x = (e.clientX - r.left) / r.width - .5;
      var y = (e.clientY - r.top) / r.height - .5;
      card.style.transform = 'rotateY(' + (x * 18) + 'deg) rotateX(' + (-y * 18) + 'deg)';
    });
    art.addEventListener('mouseleave', function(){ card.style.transform = ''; });
  }
})();
