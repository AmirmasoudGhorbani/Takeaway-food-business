/* ========================================
   KEBAB STATION KUMEU — Holiday closing
   From data-show-from until the last closed day ends, by the date in
   Auckland, whatever timezone the visitor's device is set to:
   before the closed days a line under the hours says when, and on the
   closed days "Open today" is replaced by "Closed today".
   ======================================== */

(function () {
  'use strict';

  var closedStatus = document.querySelector('[data-holiday]');
  if (!closedStatus) return;

  var openStatus = document.querySelector('[data-holiday-open]');
  var notices = document.querySelectorAll('[data-holiday-notice]');
  var closed = closedStatus.dataset.closed.split(' ');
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

  function update() {
    var today = todayInAuckland();
    var show = today >= closedStatus.dataset.showFrom && today <= lastDay;
    var closedToday = closed.indexOf(today) !== -1;
    document.documentElement.classList.toggle('is-holiday', show && !closedToday);
    closedStatus.hidden = !closedToday;
    if (openStatus) openStatus.hidden = closedToday;
    notices.forEach(function (notice) {
      // on the closed days the hero already says it
      notice.hidden = !show || (closedToday && notice.classList.contains('hero__closing'));
    });
  }

  update();
  // A tab left open past midnight catches up while open or on return.
  setInterval(update, 60000);
  document.addEventListener('visibilitychange', update);
})();
