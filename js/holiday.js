/* ========================================
   KEBAB STATION KUMEU — Holiday closing notice
   Shows from data-show-from until the last closed day ends, by the date in
   Auckland, whatever timezone the visitor's device is set to. On the closed
   days it also hides the "Open today" line. The Christmas decorations
   (css/christmas.css) are only downloaded while the notice is showing.
   ======================================== */

(function () {
  'use strict';

  var notice = document.querySelector('[data-holiday]');
  if (!notice) return;

  var detail = document.querySelector('[data-holiday-detail]');
  var status = document.getElementById('hero-status');
  var closed = notice.dataset.closed.split(' ');
  var lastDay = closed[closed.length - 1];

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

  function decorate(on) {
    document.documentElement.classList.toggle('is-christmas', on);
    if (!on || document.getElementById('christmas-css')) return;
    var link = document.createElement('link');
    link.id = 'christmas-css';
    link.rel = 'stylesheet';
    link.href = 'css/christmas.css';
    document.head.appendChild(link);
  }

  function update() {
    var today = todayInAuckland();
    var show = today >= notice.dataset.showFrom && today <= lastDay;
    notice.hidden = !show;
    decorate(show);
    if (detail) detail.hidden = !show;
    if (status) status.hidden = closed.indexOf(today) !== -1;
  }

  update();
  // A tab left open past midnight catches up while open or on return.
  setInterval(update, 60000);
  document.addEventListener('visibilitychange', update);
})();
