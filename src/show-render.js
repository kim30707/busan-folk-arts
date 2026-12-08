'use strict';
// Songyudang show cards and show pages, drawn from the public show data the way ticket sites lay them out: poster, key
// facts, sessions with seats left, then tabs for the story, notices, discounts, the visit, refund rules and the seller.
// The build renders the static pages with this file (through node:vm) and the browser renders it again with live
// seat counts, so the two always say the same thing. Everything is escaped here; callers pass plain data.
var ShowRender = (function () {
  var esc = function (v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (ch) { return {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[ch]; });
  };
  var fill = function (s, values) { return String(s).replace(/\{(\w+)\}/g, function (_, k) { return values[k] == null ? '' : values[k]; }); };
  var dot = function (d) { return String(d || '').replace(/-/g, '.'); };
  function weekday(date, t) { return t.weekdays[new Date(date + 'T00:00:00Z').getUTCDay()]; }
  function day(date, t) { return date ? dot(date) + ' (' + weekday(date, t) + ')' : ''; }
  function period(show, t) {
    var a = show.first || show.date, b = show.until || show.date;
    if (a === b) return day(a, t);
    return day(a, t) + ' ~ ' + (a.slice(0, 4) === b.slice(0, 4) ? dot(b.slice(5)) + ' (' + weekday(b, t) + ')' : day(b, t));
  }
  function between(a, b) { return Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 86400000); }
  function dday(show, today, t) {
    var n = between(today, show.date);
    if (n > 0) return 'D-' + n;
    return (show.first || show.date) < today ? t.running : t.dday;
  }
  function won(n, t) { return fill(t.won, {n: Number(n || 0).toLocaleString(t.locale)}); }
  function price(show, t) { return show.price ? fill(t.price, {n: won(show.price, t)}) : t.free; }
  function state(show, t) {
    if (show.soon) return {key: 'soon', label: fill(t.opensAt, {d: dot(String(show.opensAt).slice(5, 10)) + ' ' + String(show.opensAt).slice(11)})};
    if (show.closed) return {key: 'closed', label: t.closed};
    if (!show.open) return {key: 'full', label: t.full};
    return {key: 'open', label: t.onSale};
  }
  function minutes(show, t) {
    if (!show.runtime) return '';
    return fill(t.minutes, {n: show.runtime}) + (show.intermission ? ' (' + fill(t.intermission, {n: show.intermission}) + ')' : '');
  }
  function summary(show, t) { return [show.genre, show.age, show.runtime ? fill(t.minutes, {n: show.runtime}) : ''].filter(Boolean).join(' · '); }
  // A picture the build saved as a file is shown at once; otherwise the page script paints it from the server.
  function picture(id, o, alt, cls, eager) {
    if (!id) return '';
    var file = o.files && o.files[id];
    if (!file) return '';
    return '<img src="' + esc(file.src) + '" width="' + file.width + '" height="' + file.height + '" alt="' + esc(alt) + '"' +
      (eager ? ' fetchpriority="high"' : ' loading="lazy"') + ' decoding="async"' + (cls ? ' class="' + cls + '"' : '') + '>';
  }
  function lazyAttrs(id, o, alt) { return id && !(o.files && o.files[id]) ? ' data-poster="' + esc(id) + '" data-alt="' + esc(alt) + '"' : ''; }
  function title(show, o) { return o.en ? show.titleEn || show.title : show.title; }
  function koAttr(show, o, text) { return o.en && text && !(text === show.titleEn) ? ' lang="ko"' : ''; }
  function paragraphs(text) {
    return String(text || '').trim().split(/\n\s*\n/).filter(Boolean).map(function (p) { return '<p>' + esc(p.trim()).replace(/\n/g, '<br>') + '</p>'; }).join('');
  }

  /* A poster card for the list. */
  function card(show, t, o) {
    var name = title(show, o), s = state(show, t), alt = name + t.posterAlt, img = picture(show.poster, o, alt);
    var when = period(show, t) + (show.count > 1 ? ' · ' + fill(t.sessions, {n: show.count}) : ' ' + show.time);
    var info = summary(show, t), ko = koAttr(show, o, name);
    return '<article class="show-card is-' + s.key + '" data-genre="' + esc(show.genre || '') + '" data-state="' + s.key + '" data-free="' + (show.price ? 0 : 1) + '">' +
      '<a class="show-card-link" href="' + esc(o.href(show)) + '">' +
      '<figure class="show-card-poster' + (img ? ' has-poster' : '') + '"' + lazyAttrs(show.poster, o, alt) + '>' + img +
      '<span class="show-card-name"' + ko + '>' + esc(name) + '</span><span class="show-dday">' + esc(dday(show, o.today, t)) + '</span></figure>' +
      '<div class="show-card-body"><p class="show-badges"><span class="show-badge is-' + s.key + '">' + esc(s.label) + '</span><span class="show-badge">' + esc(price(show, t)) + '</span>' +
      (show.mode === '지정석' ? '<span class="show-badge">' + esc(t.chosen) + '</span>' : '') + '</p>' +
      '<h3' + ko + '>' + esc(name) + '</h3><p class="show-card-when">' + esc(when) + '</p>' +
      '<p class="show-card-meta"' + (o.en ? ' lang="ko"' : '') + '>' + esc(show.place) + '</p>' + (info ? '<p class="show-card-meta">' + esc(info) + '</p>' : '') + '</div></a></article>';
  }

  /* One session as a choice in the booking box. */
  function sessionLabel(show, x, t) {
    if (x.started) return t.pastSession;
    if (show.soon) return t.soonShort;
    if (show.closed) return t.closed;
    if (x.left < 1) return t.full;
    return fill(t.left, {n: x.left});
  }
  function sessionList(show) {
    return show.sessions && show.sessions.length ? show.sessions : [{key: show.date + ' ' + show.time, date: show.date, time: show.time, left: show.left, open: show.open, started: false}];
  }

  /* The whole show page. */
  function detail(show, t, o) {
    var name = title(show, o), s = state(show, t), ko = o.en ? ' lang="ko"' : '', alt = name + t.posterAlt;
    var img = picture(show.poster, o, alt, '', true), sessions = sessionList(show);
    var fact = function (label, value, raw) { return value ? '<div><dt>' + esc(label) + '</dt><dd>' + (raw ? value : esc(value)) + '</dd></div>' : ''; };
    var visit = '<span' + ko + '>' + esc(show.place) + '</span> <a class="show-inline-link" href="' + esc(o.visit) + '">' + esc(t.directions) + '</a>';
    var facts = fact(t.period, period(show, t) + (show.count > 1 ? ' · ' + fill(t.sessions, {n: show.count}) : ' ' + show.time)) +
      fact(t.placeLabel, visit, true) +
      fact(t.runtimeLabel, minutes(show, t)) +
      fact(t.ageLabel, show.age) +
      fact(t.priceLabel, price(show, t) + (show.price ? ' · ' + t.transfer : '')) +
      fact(t.way, (show.mode === '지정석' ? t.chosen : t.first) + ' · ' + fill(t.perMax, {n: show.perMax})) +
      (show.soon ? fact(t.opens, dot(String(show.opensAt).slice(0, 10)) + ' ' + String(show.opensAt).slice(11)) : '') +
      fact(t.presenter, show.group);
    var choices = sessions.map(function (x) {
      return '<li><button type="button" class="show-session" data-session="' + esc(x.key) + '" aria-pressed="false"' + (x.open ? '' : ' disabled') + '>' +
        '<b>' + esc(dot(x.date.slice(5)) + ' (' + weekday(x.date, t) + ') ' + x.time) + '</b><small>' + esc(sessionLabel(show, x, t)) + '</small></button></li>';
    }).join('');
    var bookState = s.key === 'open' ? (sessions.filter(function (x) { return x.open; }).length > 1 ? t.pickSession : '') : s.key === 'soon' ? t.soon : s.label;
    var tabs = [['show-notice', t.tabNotice, !!show.notice], ['show-info', t.tabInfo, true], ['show-discount', t.tabDiscount, !!(show.discount || show.price)],
      ['show-guide', t.tabGuide, true], ['show-refund', t.tabRefund, true], ['show-seller', t.tabSeller, true]].filter(function (x) { return x[2]; });
    var section = function (id, heading, body) { return '<section class="show-section" id="' + id + '" aria-labelledby="' + id + '-title"><h2 id="' + id + '-title">' + esc(heading) + '</h2>' + body + '</section>'; };
    var images = (show.images || []).map(function (id, i) {
      var label = fill(t.detailImage, {n: i + 1, t: name}), pic = picture(id, o, label, '');
      return '<figure class="show-detail-image"' + lazyAttrs(id, o, label) + '>' + pic + '</figure>';
    }).join('');
    var info = (show.about ? '<div class="show-text"' + ko + '>' + paragraphs(show.about) + '</div>' : '<p class="show-muted">' + esc(t.noAbout) + '</p>') +
      (show.cast ? '<dl class="show-credits"><div><dt>' + esc(t.cast) + '</dt><dd' + ko + '>' + esc(show.cast) + '</dd></div></dl>' : '') + images;
    var discount = show.discount ? '<div class="show-text"' + ko + '>' + paragraphs(show.discount) + '</div>' : '<p>' + esc(t.noDiscount) + '</p>';
    var hall = show.layout && show.layout.hall === 'songyudang';
    var guide = (show.guide ? '<div class="show-text"' + ko + '>' + paragraphs(show.guide) + '</div>' : '') +
      '<ul class="show-points"><li>' + esc(show.mode === '지정석' ? t.guideChosen : t.guideFirst) + '</li>' +
      (show.price ? '<li>' + esc(fill(t.guidePaid, {n: show.dueDays || 3})) + '</li>' : '') +
      (hall ? '<li>' + esc(t.wheelchair) + '</li>' : '') +
      '<li>' + esc(t.guideMail) + '</li><li><a href="' + esc(o.visit) + '">' + esc(t.guideVisit) + '</a></li></ul>';
    var refund = (show.refund ? '<div class="show-text"' + ko + '>' + paragraphs(show.refund) + '</div>' : '') +
      '<ul class="show-points"><li>' + esc(t.refundCancel) + '</li>' + (show.price ? '<li>' + esc(t.refundPaid) + '</li>' : '') + '</ul>';
    var seller = '<dl class="show-credits">' +
      [[t.presenter, show.group], [t.host, show.host], [t.organizer, show.organizer], [t.contact, show.contact]].filter(function (x) { return x[1]; })
        .map(function (x) { return '<div><dt>' + esc(x[0]) + '</dt><dd' + ko + '>' + esc(x[1]) + '</dd></div>'; }).join('') +
      '<div><dt>' + esc(t.platform) + '</dt><dd>' + esc(t.platformName) + '</dd></div></dl><p class="show-muted">' + esc(t.sellerNote) + '</p>';
    return '<div class="show-detail is-' + s.key + '" data-show-id="' + esc(show.id) + '">' +
      '<nav class="breadcrumbs wrap" aria-label="' + esc(t.crumb) + '"><a href="' + esc(o.home) + '">' + esc(t.home) + '</a><span aria-hidden="true">/</span>' +
      '<a href="' + esc(o.list) + '">' + esc(t.listName) + '</a><span aria-hidden="true">/</span><span aria-current="page"' + koAttr(show, o, name) + '>' + esc(name) + '</span></nav>' +
      '<div class="wrap show-top"><figure class="show-poster' + (img ? ' has-poster' : '') + '"' + lazyAttrs(show.poster, o, alt) + '>' + img +
      '<span class="show-card-name"' + koAttr(show, o, name) + '>' + esc(name) + '</span></figure>' +
      '<div class="show-summary"><p class="show-badges"><span class="show-badge is-' + s.key + '">' + esc(s.label) + '</span>' + (show.genre ? '<span class="show-badge">' + esc(show.genre) + '</span>' : '') +
      '<span class="show-dday">' + esc(dday(show, o.today, t)) + '</span></p>' +
      '<h1' + koAttr(show, o, name) + '>' + esc(name) + '</h1>' + (show.titleEn && !o.en ? '<p class="show-title-en" lang="en">' + esc(show.titleEn) + '</p>' : o.en && show.titleEn ? '<p class="show-title-en" lang="ko">' + esc(show.title) + '</p>' : '') +
      '<dl class="show-facts">' + facts + '</dl></div>' +
      '<aside class="show-book" id="show-book" aria-labelledby="show-book-title"><h2 id="show-book-title">' + esc(t.bookBox) + '</h2>' +
      '<p class="show-book-price">' + esc(price(show, t)) + '</p><ol class="show-sessions">' + choices + '</ol>' +
      '<p class="show-book-state" data-book-state aria-live="polite">' + esc(bookState) + '</p>' +
      '<button type="button" class="button vermilion show-book-go" data-book-go' + (s.key === 'open' ? '' : ' disabled') + '>' + esc(s.key === 'open' ? t.book : s.label) + '</button>' +
      '<a class="text-link" href="' + esc(o.lookup) + '">' + esc(t.lookupLink) + '</a></aside></div>' +
      '<nav class="show-tabs" aria-label="' + esc(t.tabsLabel) + '"><div class="wrap">' + tabs.map(function (x) { return '<a href="#' + x[0] + '">' + esc(x[1]) + '</a>'; }).join('') + '</div></nav>' +
      '<div class="wrap show-body">' +
      (show.notice ? section('show-notice', t.tabNotice, '<div class="show-text show-notice"' + ko + '>' + paragraphs(show.notice) + '</div>') : '') +
      section('show-info', t.tabInfo, info) +
      (show.discount || show.price ? section('show-discount', t.tabDiscount, discount) : '') +
      section('show-guide', t.tabGuide, guide) +
      section('show-refund', t.tabRefund, refund) +
      section('show-seller', t.tabSeller, seller) +
      '</div></div>';
  }
  return {card: card, detail: detail, period: period, day: day, dday: dday, price: price, state: state, won: won, fill: fill, esc: esc, sessions: sessionList};
})();
if (typeof window !== 'undefined') window.ShowRender = ShowRender;
