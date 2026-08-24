/* ==========================================================================
   North Star Bakery — data and storage layer
   Touchstone 4

   Loaded first on every page. Everything hangs off a single global, NSB,
   so the two UI scripts share one catalogue, one storage key, and one
   copy of the shopper's pickup list.

   Plain script (not an ES module) on purpose: ES modules are blocked by
   the browser when a page is opened directly from disk over file://, and
   this project should still work for someone who downloads the repo
   rather than visiting the hosted copy.
   ========================================================================== */

window.NSB = (function () {
  'use strict';

  var PICKS_KEY = 'nsb.pickupList.v1';
  var PREFS_KEY = 'nsb.formPrefs.v1';

  /* ------------------------------------------------------------------------
     ARRAY 1 — the product catalogue.

     One object per item the bakery sells. The id is what gets written to
     storage, so the display name and price can change later without
     breaking a list somebody already saved.

     priceIsMinimum marks items quoted as "from" a price, and notice marks
     items that cannot be picked up the same day. Both are used to decide
     what the pickup list warns about and which request type the contact
     form pre-selects.
     ---------------------------------------------------------------------- */
  var PRODUCTS = [
    { id: 'sourdough',   name: 'North Star Sourdough',    price:  8.00, category: 'Breads',   notice: null },
    { id: 'honey-rye',   name: 'Honey Rye Sandwich Loaf', price:  7.50, category: 'Breads',   notice: null },
    { id: 'batard',      name: 'Seeded Country Batard',   price:  8.50, category: 'Breads',   notice: null },
    { id: 'baguette',    name: 'Weekend Baguettes',       price:  4.00, category: 'Breads',   notice: null },
    { id: 'morning-bun', name: 'Belmont Morning Buns',    price:  4.25, category: 'Pastries', notice: null },
    { id: 'croissant',   name: 'Butter Croissants',       price:  3.75, category: 'Pastries', notice: null },
    { id: 'scone',       name: 'Seasonal Scones',         price:  3.50, category: 'Pastries', notice: null },
    { id: 'cake-single', name: 'Single Layer Cake, 8 inch', price: 34.00, category: 'Cakes',
      notice: '72 hours', requestType: 'cake' },
    { id: 'cake-double', name: 'Double Layer Cake, 9 inch', price: 58.00, category: 'Cakes',
      notice: '72 hours', requestType: 'cake' },
    { id: 'catering',    name: 'Event or Catering Tray',  price: 45.00, category: 'Cakes',
      notice: 'one week', requestType: 'catering', priceIsMinimum: true }
  ];

  /* ------------------------------------------------------------------------
     ARRAY 2 — the shopper's pickup list.

     Kept deliberately small: [{ id: 'sourdough', qty: 2 }, ...]. Only the
     id and quantity are stored, never the name or price, so a saved list
     always reflects today's catalogue.
     ---------------------------------------------------------------------- */
  var picks = [];

  /* ARRAY 3 — functions to call whenever the list changes. The products
     page renders two separate things (the card buttons and the list panel)
     and every page renders the header badge, so rather than have each
     click handler remember to refresh all of them, they subscribe here. */
  var listeners = [];

  /* ------------------------------------------------------------------------
     Storage helpers

     localStorage throws rather than returning null in a few real
     situations — Safari private browsing, and browsers with site data
     disabled. Every access is wrapped so that the feature degrades to
     working-but-forgetful instead of throwing and killing the script.
     ---------------------------------------------------------------------- */

  function storageAvailable() {
    try {
      var probe = '__nsb_probe__';
      window.localStorage.setItem(probe, '1');
      window.localStorage.removeItem(probe);
      return true;
    } catch (err) {
      return false;
    }
  }

  var canStore = storageAvailable();

  function readJSON(key, fallback) {
    if (!canStore) { return fallback; }
    try {
      var raw = window.localStorage.getItem(key);
      if (!raw) { return fallback; }
      return JSON.parse(raw);
    } catch (err) {
      // Corrupt or hand-edited value: discard it rather than crash.
      try { window.localStorage.removeItem(key); } catch (ignored) {}
      return fallback;
    }
  }

  function writeJSON(key, value) {
    if (!canStore) { return false; }
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (err) {
      return false;
    }
  }

  /* ------------------------------------------------------------------------
     Catalogue lookups
     ---------------------------------------------------------------------- */

  function findProduct(id) {
    for (var i = 0; i < PRODUCTS.length; i++) {
      if (PRODUCTS[i].id === id) { return PRODUCTS[i]; }
    }
    return null;
  }

  function formatMoney(amount) {
    return '$' + amount.toFixed(2);
  }

  /* ------------------------------------------------------------------------
     Reading and changing the pickup list
     ---------------------------------------------------------------------- */

  function loadPicks() {
    var stored = readJSON(PICKS_KEY, []);
    picks = [];
    if (!Array.isArray(stored)) { return picks; }

    // Rebuild defensively: drop anything whose id is no longer sold and
    // clamp quantities, so a stale or tampered value cannot break the page.
    stored.forEach(function (entry) {
      if (!entry || !findProduct(entry.id)) { return; }
      var qty = parseInt(entry.qty, 10);
      if (!isFinite(qty) || qty < 1) { qty = 1; }
      if (qty > 200) { qty = 200; }
      picks.push({ id: entry.id, qty: qty });
    });
    return picks;
  }

  function savePicks() {
    writeJSON(PICKS_KEY, picks);
    listeners.forEach(function (fn) { fn(); });
  }

  function indexOfPick(id) {
    for (var i = 0; i < picks.length; i++) {
      if (picks[i].id === id) { return i; }
    }
    return -1;
  }

  function hasPick(id) {
    return indexOfPick(id) !== -1;
  }

  function addPick(id) {
    if (!findProduct(id) || hasPick(id)) { return; }
    picks.push({ id: id, qty: 1 });
    savePicks();
  }

  function removePick(id) {
    var at = indexOfPick(id);
    if (at === -1) { return; }
    picks.splice(at, 1);
    savePicks();
  }

  function setQty(id, qty) {
    var at = indexOfPick(id);
    if (at === -1) { return; }
    var n = parseInt(qty, 10);
    if (!isFinite(n) || n < 1) { n = 1; }
    if (n > 200) { n = 200; }
    picks[at].qty = n;
    savePicks();
  }

  function clearPicks() {
    picks = [];
    savePicks();
  }

  /* Hydrated view of the list: pairs each saved id with its catalogue
     object so the UI never has to look products up itself. */
  function getPicks() {
    return picks.map(function (entry) {
      return { product: findProduct(entry.id), qty: entry.qty };
    });
  }

  function countItems() {
    return picks.reduce(function (sum, entry) { return sum + entry.qty; }, 0);
  }

  function subtotal() {
    return getPicks().reduce(function (sum, row) {
      return sum + (row.product.price * row.qty);
    }, 0);
  }

  /* True when any pick is quoted "from" a price, so totals can be shown
     as an estimate rather than a promise. */
  function subtotalIsEstimate() {
    return getPicks().some(function (row) { return row.product.priceIsMinimum === true; });
  }

  /* The longest lead time across the list — drives the panel's warning. */
  function noticeRequired() {
    var found = null;
    getPicks().forEach(function (row) {
      if (row.product.notice === 'one week') { found = 'one week'; }
      else if (row.product.notice === '72 hours' && found !== 'one week') { found = '72 hours'; }
    });
    return found;
  }

  /* Which radio button the contact form should pre-select, derived from
     what is actually on the list rather than asked again. */
  function suggestedRequestType() {
    var type = 'preorder';
    getPicks().forEach(function (row) {
      if (row.product.requestType === 'catering') { type = 'catering'; }
      else if (row.product.requestType === 'cake' && type !== 'catering') { type = 'cake'; }
    });
    return type;
  }

  /* Plain-text version of the list, used to pre-fill the order textarea. */
  function toOrderText() {
    return getPicks().map(function (row) {
      return row.qty + ' × ' + row.product.name;
    }).join('\n');
  }

  /* ------------------------------------------------------------------------
     Small preference bag — remembers non-personal form choices only
     (request type and pickup date). No name, email, or phone is ever
     written to storage.
     ---------------------------------------------------------------------- */

  function getPrefs() {
    var prefs = readJSON(PREFS_KEY, {});
    return (prefs && typeof prefs === 'object') ? prefs : {};
  }

  function savePref(key, value) {
    var prefs = getPrefs();
    prefs[key] = value;
    writeJSON(PREFS_KEY, prefs);
  }

  function onChange(fn) {
    if (typeof fn === 'function') { listeners.push(fn); }
  }

  loadPicks();

  return {
    PRODUCTS: PRODUCTS,
    canStore: canStore,
    findProduct: findProduct,
    formatMoney: formatMoney,
    getPicks: getPicks,
    hasPick: hasPick,
    addPick: addPick,
    removePick: removePick,
    setQty: setQty,
    clearPicks: clearPicks,
    countItems: countItems,
    subtotal: subtotal,
    subtotalIsEstimate: subtotalIsEstimate,
    noticeRequired: noticeRequired,
    suggestedRequestType: suggestedRequestType,
    toOrderText: toOrderText,
    getPrefs: getPrefs,
    savePref: savePref,
    onChange: onChange
  };
})();
