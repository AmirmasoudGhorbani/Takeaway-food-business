/* ========================================
   KEBAB STATION KUMEU — New Year theme
   Greeting, party hat and hero fireworks. Shows between data-show-from and
   data-show-until by the date in Auckland, then clears itself. The
   stylesheet and the canvas only load while the theme is on.
   ======================================== */

(function () {
  'use strict';

  var greeting = document.querySelector('[data-new-year]');
  var hero = document.getElementById('hero');
  if (!greeting || !hero) return;

  var COLOURS = ['#f0a72e', '#ff8a4c', '#f5ede0', '#ffd27a'];
  var OPENING_BURSTS = 5; // close together, then only one now and then
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var sky = null;

  function todayInAuckland() {
    var parts = {};
    new Intl.DateTimeFormat('en-NZ', {
      timeZone: 'Pacific/Auckland',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    })
      .formatToParts(new Date())
      .forEach(function (part) {
        parts[part.type] = part.value;
      });
    return parts.year + '-' + parts.month + '-' + parts.day;
  }

  function between(min, max) {
    return min + Math.random() * (max - min);
  }

  function createSky() {
    var canvas = document.createElement('canvas');
    canvas.className = 'new-year-sky';
    canvas.setAttribute('aria-hidden', 'true');
    hero.insertBefore(canvas, hero.querySelector('.hero__inner'));

    var ctx = canvas.getContext('2d');
    var bursts = [];
    var launched = 0;
    var nextLaunch = 0.4;
    var clock = 0;
    var last = 0;
    var frame = 0;
    var width, height;

    function resize() {
      var ratio = Math.min(window.devicePixelRatio || 1, 2);
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = width * ratio;
      canvas.height = height * ratio;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      if (reduced) drawStill();
    }

    function createBurst(x, y) {
      var radius = Math.min(180, Math.max(90, width * 0.13)) * between(0.8, 1.1);
      var sparks = [];
      for (var i = 0; i < 90; i++) {
        sparks.push({
          angle: between(0, Math.PI * 2),
          // the square root spreads sparks evenly over the disc
          reach: radius * Math.sqrt(between(0.12, 1)),
          size: between(0.6, 1.5),
          life: between(0.65, 1)
        });
      }
      return {
        x: x,
        y: y,
        born: clock,
        radius: radius,
        colour: COLOURS[launched % COLOURS.length],
        sparks: sparks
      };
    }

    function launch() {
      var wide = width >= 900;
      // Wide screens: the dark gap between the headline and the spit.
      // Phones: the band between the header and the headline.
      var side = launched % 2;
      var x = wide
        ? width * (side ? between(0.5, 0.57) : between(0.36, 0.44))
        : width * (side ? between(0.74, 0.88) : between(0.12, 0.26));
      var y = wide ? height * between(0.2, 0.36) : 84 + between(34, 78);
      bursts.push(createBurst(x, y));
      launched++;
      nextLaunch = clock + (launched < OPENING_BURSTS ? between(1, 1.6) : between(5, 7));
    }

    function place(burst, spark, age) {
      var out = 1 - Math.pow(1 - age, 4);
      return {
        x: burst.x + Math.cos(spark.angle) * spark.reach * out,
        y: burst.y + Math.sin(spark.angle) * spark.reach * out + 60 * age * age
      };
    }

    // age runs 0 to 1: a flash, then sparks shoot out, slow, droop and fade
    function drawBurst(burst, age) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = burst.colour;
      ctx.strokeStyle = burst.colour;
      ctx.lineCap = 'round';

      var glow = ctx.createRadialGradient(
        burst.x, burst.y, 0, burst.x, burst.y, burst.radius
      );
      glow.addColorStop(0, burst.colour);
      glow.addColorStop(1, 'transparent');
      ctx.save();
      ctx.globalAlpha = 0.28 * Math.pow(1 - age, 3);
      ctx.fillStyle = glow;
      ctx.fillRect(
        burst.x - burst.radius, burst.y - burst.radius,
        burst.radius * 2, burst.radius * 2
      );
      ctx.restore();

      // fade in, so sparks still bunched together don't add up to a white blob
      var rise = Math.min(1, age / 0.12);
      burst.sparks.forEach(function (spark) {
        var left = (1 - age / spark.life) * rise;
        if (left <= 0) return;
        var head = place(burst, spark, age);
        // three short pieces, each fainter, make a soft tail
        for (var i = 1; i <= 3; i++) {
          var from = place(burst, spark, Math.max(0, age - 0.025 * i));
          var to = i === 1 ? head : place(burst, spark, Math.max(0, age - 0.025 * (i - 1)));
          ctx.globalAlpha = (left * 0.5) / i;
          ctx.lineWidth = spark.size;
          ctx.beginPath();
          ctx.moveTo(from.x, from.y);
          ctx.lineTo(to.x, to.y);
          ctx.stroke();
        }
        ctx.globalAlpha = left * 0.22;
        ctx.beginPath();
        ctx.arc(head.x, head.y, spark.size * 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = Math.min(1, left * 1.4);
        ctx.beginPath();
        ctx.arc(head.x, head.y, spark.size, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    }

    function drawStill() {
      launched = 0;
      bursts = [];
      launch();
      launch();
      ctx.clearRect(0, 0, width, height);
      bursts.forEach(function (burst) {
        drawBurst(burst, 0.25);
      });
    }

    function tick(now) {
      clock += Math.min(0.05, last ? (now - last) / 1000 : 0);
      last = now;
      if (clock >= nextLaunch) launch();
      ctx.clearRect(0, 0, width, height);
      bursts = bursts.filter(function (burst) {
        var age = (clock - burst.born) / 2.6;
        if (age >= 1) return false;
        drawBurst(burst, age);
        return true;
      });
      frame = requestAnimationFrame(tick);
    }

    // Only run while the top of the page is on screen.
    function sync() {
      var run = !reduced && !document.hidden && window.scrollY < window.innerHeight * 0.5;
      if (run && !frame) {
        last = 0;
        frame = requestAnimationFrame(tick);
      } else if (!run && frame) {
        cancelAnimationFrame(frame);
        frame = 0;
        bursts = [];
        ctx.clearRect(0, 0, width, height);
      }
    }

    resize();
    sync();
    window.addEventListener('resize', resize);
    window.addEventListener('scroll', sync, { passive: true });
    document.addEventListener('visibilitychange', sync);

    return {
      remove: function () {
        cancelAnimationFrame(frame);
        window.removeEventListener('resize', resize);
        window.removeEventListener('scroll', sync);
        document.removeEventListener('visibilitychange', sync);
        canvas.remove();
      }
    };
  }

  function loadStyles(done) {
    if (document.getElementById('new-year-css')) return done();
    var link = document.createElement('link');
    link.id = 'new-year-css';
    link.rel = 'stylesheet';
    link.href = 'css/new-year.css';
    link.onload = done;
    document.head.appendChild(link);
  }

  function isOn() {
    var today = todayInAuckland();
    return today >= greeting.dataset.showFrom && today <= greeting.dataset.showUntil;
  }

  function update() {
    var on = isOn();
    greeting.hidden = !on;
    document.documentElement.classList.toggle('is-new-year', on);
    if (on && !sky) {
      loadStyles(function () {
        if (!sky && isOn()) sky = createSky();
      });
    } else if (!on && sky) {
      sky.remove();
      sky = null;
    }
  }

  update();
  // A tab left open past midnight catches up while open or on return.
  setInterval(update, 60000);
  document.addEventListener('visibilitychange', update);
})();
