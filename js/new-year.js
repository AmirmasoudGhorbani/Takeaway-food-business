/* ========================================
   KEBAB STATION KUMEU — New Year theme
   A sparkler writes "Happy New Year" above the headline, then golden
   fireworks open behind the text, and the logo wears a party hat. Shows
   from data-show-from until data-show-until by the clock in Auckland, then
   clears itself. The stylesheet and the canvas only load while it is on.
   ======================================== */

(function () {
  'use strict';

  var greeting = document.querySelector('[data-new-year]');
  var hero = document.getElementById('hero');
  if (!greeting || !hero) return;

  var COLOURS = ['#ffc45a', '#ff8a4c', '#ffe3ae', '#f0a72e'];
  var OPENING_BURSTS = 5; // close together, then only one now and then
  var BURST_LIFE = 3; // seconds
  var WRITE_START = 1.2; // seconds, once the loading overlay is gone
  var WRITE_TIME = 3.8;

  // "Happy New Year" as pen strokes, in a box 233 wide and 33 tall.
  // Lettering: Hershey script, a public single-line typeface.
  var BOX_WIDTH = 233;
  var BOX_HEIGHT = 33;
  var STROKES = [
    '6,7 4,6 3,4 3,3 4,1 6,0 7,0 9,1 10,3 10,5 9,9 7,15 5,19 3,21 1,21 0,20 0,18',
    '6,12 15,9 17,8 20,6 22,4 23,2 23,1 22,0 21,0 19,2 17,6 15,12 14,17 14,20 15,21 16,21 18,20 19,19 21,16',
    '32,15 31,13 29,12 27,12 25,13 24,14 23,16 23,18 24,20 26,21 28,21 30,20 31,18 33,12 32,17 32,20 33,21 34,21 36,20 37,19 39,16 41,13 42,11 41,15 35,33',
    '41,15 42,13 44,12 46,12 48,13 49,15 49,17 48,19 47,20 45,21',
    '41,20 43,21 46,21 49,20 51,19 54,16 56,13 57,11 56,15 50,33',
    '56,15 57,13 59,12 61,12 63,13 64,15 64,17 63,19 62,20 60,21',
    '56,20 58,21 61,21 64,20 66,19 69,16 71,12 69,18 69,20 70,21 72,21 74,20 76,18 78,15',
    '79,12 73,30 72,32 70,33 69,32 69,30 70,27 73,24 76,22 78,21 81,19 84,16',
    '105,7 103,6 102,4 102,3 103,1 105,0 106,0 108,1 109,3 109,5 108,10 107,14 105,21',
    '107,14 110,6 112,2 113,1 115,0 117,0 119,1 120,3 120,5 119,10 117,17 117,20 118,21 119,21 121,20 122,19 124,16',
    '125,19 127,18 128,17 129,15 129,13 128,12 127,12 125,13 124,15 124,18 125,20 127,21 129,21 131,20 132,19 134,16',
    '137,12 135,14 134,17 134,19 135,21 137,21 139,20 141,18',
    '143,12 141,18 141,20 142,21 144,21 146,20 148,18 149,15 149,12 150,16 151,17 153,17 155,16',
    '176,7 174,6 173,4 173,3 174,1 176,0 177,0 179,1 180,3 180,5 179,9 178,12 177,16 177,18 178,20 179,21 181,21 183,20 185,18 187,15 188,13 190,7',
    '192,0 190,7 187,17 185,23 183,28 181,32 179,33 178,32 178,30 179,27 181,24 184,21 187,19 192,16',
    '195,19 197,18 198,17 199,15 199,13 198,12 197,12 195,13 194,15 194,18 195,20 197,21 199,21 201,20 202,19 204,16',
    '213,15 212,13 210,12 208,12 206,13 205,14 204,16 204,18 205,20 207,21 209,21 211,20 212,18 214,12 213,17 213,20 214,21 215,21 217,20 218,19 220,16 222,13 223,11 223,13 226,13 227,14 227,16 226,19 226,20 227,21 228,21 230,20 231,19 233,16'
  ];
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var sky = null;

  // "2026-12-31T23:00", the same shape as data-show-from and data-show-until
  function nowInAuckland() {
    var parts = {};
    new Intl.DateTimeFormat('en-NZ', {
      timeZone: 'Pacific/Auckland',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23'
    })
      .formatToParts(new Date())
      .forEach(function (part) {
        parts[part.type] = part.value;
      });
    return parts.year + '-' + parts.month + '-' + parts.day + 'T' + parts.hour + ':' + parts.minute;
  }

  function between(min, max) {
    return min + Math.random() * (max - min);
  }

  // Pen strokes as smooth points, each knowing how far along the writing it is.
  // Lifting the pen between strokes counts for a third of the distance.
  function buildPath() {
    var length = 0;
    var previous = null;
    var strokes = STROKES.map(function (text) {
      var p = text.split(' ').map(function (pair) {
        return pair.split(',').map(Number);
      });
      var points = [];
      for (var i = 0; i < p.length - 1; i++) {
        var a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)];
        for (var k = i ? 1 : 0; k <= 5; k++) {
          var t = k / 5, t2 = t * t, t3 = t2 * t;
          var at = [0, 1].map(function (n) {
            return 0.5 * (2 * b[n] + (c[n] - a[n]) * t +
              (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * t2 +
              (3 * b[n] - a[n] - 3 * c[n] + d[n]) * t3);
          });
          if (previous) {
            var step = Math.hypot(at[0] - previous[0], at[1] - previous[1]);
            length += points.length ? step : step / 3;
          }
          points.push({ x: at[0], y: at[1], at: length });
          previous = at;
        }
      }
      return points;
    });
    return { strokes: strokes, length: length };
  }

  function createSky() {
    var canvas = document.createElement('canvas');
    canvas.className = 'new-year-sky';
    canvas.setAttribute('aria-hidden', 'true');
    hero.insertBefore(canvas, hero.querySelector('.hero__inner'));

    var ctx = canvas.getContext('2d');
    var path = buildPath();
    var preloader = document.getElementById('preloader');
    var bursts = [];
    var embers = [];
    var launched = 0;
    var nextLaunch = WRITE_START + WRITE_TIME + 0.1;
    var clock = 0;
    var last = 0;
    var frame = 0;
    var ratio, width, height, box, unit, written;

    function resize() {
      ratio = Math.min(window.devicePixelRatio || 1, 2);
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = width * ratio;
      canvas.height = height * ratio;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.lineCap = ctx.lineJoin = 'round';

      var from = hero.getBoundingClientRect();
      var rect = greeting.getBoundingClientRect();
      unit = rect.width * 0.97 / BOX_WIDTH;
      box = {
        x: rect.left - from.left + rect.width * 0.015,
        y: rect.top - from.top + (rect.height - BOX_HEIGHT * unit) / 2
      };
      written = null;
      if (reduced) drawStill();
    }

    /* ---------- the writing ---------- */

    function trace(target, from, to) {
      target.beginPath();
      path.strokes.forEach(function (points) {
        if (points[0].at > to || points[points.length - 1].at < from) return;
        var pen = false;
        points.forEach(function (p) {
          if (p.at < from || p.at > to) return;
          if (pen) target.lineTo(p.x * unit, p.y * unit);
          else target.moveTo(p.x * unit, p.y * unit);
          pen = true;
        });
      });
    }

    function drawWriting(target, to) {
      // from a wide soft glow in to a bright core
      [[9, 'rgba(232,83,31,0.10)'], [5, 'rgba(255,140,50,0.20)'], [2.6, 'rgba(255,176,72,0.55)'], [1.35, '#ffe2a6']]
        .forEach(function (layer) {
          target.lineWidth = layer[0] * unit;
          target.strokeStyle = layer[1];
          trace(target, 0, to);
          target.stroke();
        });
    }

    // Once complete the writing never changes, so it is kept as a picture.
    function finishedWriting() {
      if (written) return written;
      written = document.createElement('canvas');
      written.pad = 8 * unit;
      written.width = Math.ceil((BOX_WIDTH * unit + written.pad * 2) * ratio);
      written.height = Math.ceil((BOX_HEIGHT * unit + written.pad * 2) * ratio);
      var target = written.getContext('2d');
      target.setTransform(ratio, 0, 0, ratio, written.pad * ratio, written.pad * ratio);
      target.lineCap = target.lineJoin = 'round';
      target.globalCompositeOperation = 'lighter';
      drawWriting(target, path.length);
      return written;
    }

    function penAt(distance) {
      for (var i = 0; i < path.strokes.length; i++) {
        var points = path.strokes[i];
        if (points[points.length - 1].at < distance) continue;
        for (var j = 0; j < points.length; j++) if (points[j].at >= distance) return points[j];
      }
      return null;
    }

    function drawSparkler(x, y) {
      var glow = ctx.createRadialGradient(x, y, 0, x, y, 24 * unit);
      glow.addColorStop(0, 'rgba(255,240,205,0.95)');
      glow.addColorStop(0.12, 'rgba(255,200,100,0.55)');
      glow.addColorStop(0.45, 'rgba(255,130,40,0.16)');
      glow.addColorStop(1, 'rgba(255,110,30,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(x - 24 * unit, y - 24 * unit, 48 * unit, 48 * unit);
      ctx.strokeStyle = '#ffe9c2';
      for (var i = 0; i < 22; i++) {
        var angle = between(0, Math.PI * 2);
        var reach = between(4, 17) * unit;
        ctx.globalAlpha = between(0.3, 1);
        ctx.lineWidth = between(0.4, 1.1);
        ctx.beginPath();
        ctx.moveTo(x + Math.cos(angle) * reach * 0.25, y + Math.sin(angle) * reach * 0.25);
        ctx.lineTo(x + Math.cos(angle) * reach, y + Math.sin(angle) * reach);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }

    function dropEmber(x, y, force) {
      if (embers.length > 150) return;
      var angle = between(0, Math.PI * 2);
      var speed = between(10, 95) * force;
      embers.push({
        x: x, y: y,
        vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 25 * force,
        age: 0, life: between(0.5, 1.5), size: between(0.5, 1.4)
      });
    }

    function drawEmbers(dt) {
      embers = embers.filter(function (e) {
        e.age += dt;
        if (e.age >= e.life) return false;
        e.vy += 150 * dt;
        e.vx *= 1 - 1.4 * dt;
        e.x += e.vx * dt;
        e.y += e.vy * dt;
        var left = 1 - e.age / e.life;
        ctx.globalAlpha = left;
        ctx.strokeStyle = left > 0.7 ? '#fff0cf' : left > 0.35 ? '#ffb548' : '#ff7a33';
        ctx.lineWidth = e.size;
        ctx.beginPath();
        ctx.moveTo(e.x, e.y);
        ctx.lineTo(e.x - e.vx * 0.035, e.y - e.vy * 0.035);
        ctx.stroke();
        return true;
      });
      ctx.globalAlpha = 1;
    }

    function drawGreeting(dt) {
      var progress = (clock - WRITE_START) / WRITE_TIME;
      if (progress <= 0) return;
      if (progress < 1) {
        var distance = path.length * progress;
        ctx.save();
        ctx.translate(box.x, box.y);
        drawWriting(ctx, distance);
        // still white-hot just behind the sparkler
        ctx.strokeStyle = 'rgba(255,250,235,0.9)';
        ctx.lineWidth = 1.6 * unit;
        trace(ctx, distance - 26, distance);
        ctx.stroke();
        ctx.restore();
        var pen = penAt(distance);
        if (pen) {
          var x = box.x + pen.x * unit, y = box.y + pen.y * unit;
          for (var i = 0; i < 3; i++) dropEmber(x, y, 1);
          drawSparkler(x, y);
        }
        return;
      }
      var picture = finishedWriting();
      // a last flare as the sparkler leaves, then a slow glow like coals
      ctx.globalAlpha = 0.9 + 0.1 * Math.sin(clock * 1.7);
      ctx.drawImage(picture, box.x - picture.pad, box.y - picture.pad, picture.width / ratio, picture.height / ratio);
      ctx.globalAlpha = 1;
      if (Math.random() < dt * 5) {
        var stroke = path.strokes[Math.floor(Math.random() * path.strokes.length)];
        var p = stroke[Math.floor(Math.random() * stroke.length)];
        dropEmber(box.x + p.x * unit, box.y + p.y * unit, 0.25);
      }
    }

    /* ---------- fireworks ---------- */

    function createBurst(x, y) {
      var radius = Math.min(190, Math.max(84, width * 0.13)) * between(0.85, 1.1);
      var sparks = [];
      for (var i = 0; i < 110; i++) {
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
      // Phones: the band between the header and the greeting.
      var side = launched % 2;
      var x = wide
        ? width * (side ? between(0.5, 0.58) : between(0.38, 0.46))
        : width * (side ? between(0.72, 0.9) : between(0.12, 0.34));
      var y = wide
        ? height * between(0.2, 0.42)
        : box.y - between(8, 40);
      bursts.push(createBurst(x, y));
      launched++;
      nextLaunch = clock + (launched < OPENING_BURSTS ? between(0.5, 1) : between(3.5, 5.5));
    }

    // age runs 0 to 1: a flash, then sparks shoot out, slow, droop and fade
    function drawBurst(burst, age) {
      if (age < 0.12) {
        var flash = ctx.createRadialGradient(burst.x, burst.y, 0, burst.x, burst.y, burst.radius);
        flash.addColorStop(0, 'rgba(255,226,170,' + 0.4 * (1 - age / 0.12) + ')');
        flash.addColorStop(1, 'rgba(255,170,80,0)');
        ctx.fillStyle = flash;
        ctx.fillRect(burst.x - burst.radius, burst.y - burst.radius, burst.radius * 2, burst.radius * 2);
      }
      var place = function (spark, a) {
        var out = 1 - Math.pow(1 - a, 4);
        return [
          burst.x + Math.cos(spark.angle) * spark.reach * out,
          burst.y + Math.sin(spark.angle) * spark.reach * out + burst.radius * 0.55 * a * a
        ];
      };
      burst.sparks.forEach(function (spark) {
        var left = 1 - age / spark.life;
        if (left <= 0) return;
        // long hanging tails, brightest at the head
        for (var j = 0; j < 4; j++) {
          var a = place(spark, Math.max(0, age - j * 0.035));
          var b = place(spark, Math.max(0, age - (j + 1) * 0.035));
          ctx.globalAlpha = Math.min(1, left * 1.5) * (1 - j / 4) * 0.8;
          ctx.strokeStyle = burst.colour;
          ctx.lineWidth = spark.size * (1 - j * 0.18);
          ctx.beginPath();
          ctx.moveTo(a[0], a[1]);
          ctx.lineTo(b[0], b[1]);
          ctx.stroke();
        }
        var head = place(spark, age);
        var twinkle = age < 0.35 || Math.random() > 0.35;
        ctx.globalAlpha = Math.min(1, left * 1.8) * (twinkle ? 1 : 0.35);
        ctx.fillStyle = '#fff4dc';
        ctx.beginPath();
        ctx.arc(head[0], head[1], spark.size * 0.85, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.globalAlpha = 1;
    }

    /* ---------- running it ---------- */

    // Reduced motion: the finished writing and two quiet bursts, not moving.
    function drawStill() {
      ctx.clearRect(0, 0, width, height);
      ctx.globalCompositeOperation = 'lighter';
      launched = 0;
      bursts = [];
      launch();
      launch();
      bursts.forEach(function (burst) {
        drawBurst(burst, 0.3);
      });
      var picture = finishedWriting();
      ctx.drawImage(picture, box.x - picture.pad, box.y - picture.pad, picture.width / ratio, picture.height / ratio);
    }

    function tick(now) {
      var dt = Math.min(0.05, last ? (now - last) / 1000 : 0);
      last = now;
      frame = requestAnimationFrame(tick);
      if (!clock && preloader && !preloader.hidden && !preloader.classList.contains('is-hidden')) return;
      clock += dt;
      if (clock >= nextLaunch) launch();
      ctx.clearRect(0, 0, width, height);
      ctx.globalCompositeOperation = 'lighter';
      bursts = bursts.filter(function (burst) {
        var age = (clock - burst.born) / BURST_LIFE;
        if (age >= 1) return false;
        drawBurst(burst, age);
        return true;
      });
      drawGreeting(dt);
      drawEmbers(dt);
    }

    // Only run while the top of the page is on screen.
    function sync() {
      if (reduced) return;
      var run = !document.hidden && window.scrollY < window.innerHeight * 0.5;
      if (run && !frame) {
        last = 0;
        frame = requestAnimationFrame(tick);
      } else if (!run && frame) {
        cancelAnimationFrame(frame);
        frame = 0;
        bursts = [];
        embers = [];
        ctx.clearRect(0, 0, width, height);
      }
    }

    resize();
    sync();
    // the greeting moves when the web fonts arrive
    var sizes = new ResizeObserver(resize);
    sizes.observe(hero.querySelector('.hero__copy'));
    sizes.observe(canvas);
    window.addEventListener('scroll', sync, { passive: true });
    document.addEventListener('visibilitychange', sync);

    return {
      remove: function () {
        cancelAnimationFrame(frame);
        sizes.disconnect();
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
    var now = nowInAuckland();
    return now >= greeting.dataset.showFrom && now < greeting.dataset.showUntil;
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
