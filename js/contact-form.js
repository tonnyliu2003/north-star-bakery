/* ==========================================================================
   North Star Bakery — pre-order form
   Touchstone 4

   Two jobs on contact.html:

   1. Pre-fill  — turn the saved pickup list into a starting order, and
                  restore the request type and pickup date chosen last time.
   2. Validate  — check the form in the browser before it is submitted,
                  showing each problem next to the field that caused it.

   The HTML validation attributes from Touchstone 2 (required, type,
   pattern, min, max, minlength) are all still in the markup. This script
   adds a second layer with messages written for this bakery, because the
   browser's own bubbles appear one at a time, vanish on click, and cannot
   say things like "we are closed on Mondays".
   ========================================================================== */

(function (NSB) {
  'use strict';

  var form = document.querySelector('form[action="/submit-preorder"]');
  if (!form || !NSB) { return; }

  var CLOSED_WEEKDAY = 1; // Monday, per the hours on every page.

  /* The browser's own constraint validation runs *before* the submit event,
     so it would block submission and show its own bubble before any of the
     code below got a chance to run. Turning it off here — from JavaScript
     rather than with a novalidate attribute in the HTML — hands validation
     to this script when it loads, while leaving the required/type/pattern
     attributes in the markup as the fallback for a visitor whose
     JavaScript never runs. */
  form.noValidate = true;

  /* ------------------------------------------------------------------------
     OBJECT 1 — the validation rules.

     Each key is a field id; each value says how to find the field, what
     counts as valid, and exactly what to say when it is not. Keeping the
     rules as data means validateForm() below never has to grow an
     if-statement per field.
     ---------------------------------------------------------------------- */
  var RULES = {
    'full-name': {
      label: 'Full name',
      test: function (value) { return value.trim().length >= 2; },
      message: 'Please enter the name we should put on the order — at least 2 characters.'
    },
    'email': {
      label: 'Email address',
      test: function (value) {
        // Deliberately simple: something, an @, a dot, and no spaces. The
        // goal is catching typos, not policing every legal address.
        return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim());
      },
      message: 'Please enter an email address we can reply to, like you@example.com.'
    },
    'phone': {
      label: 'Phone number',
      optional: true,
      test: function (value) { return /^[0-9]{3}-[0-9]{3}-[0-9]{4}$/.test(value.trim()); },
      message: 'Please use the format 555-555-0142, or leave this blank.'
    },
    'pickup-date': {
      label: 'Requested pickup date',
      test: function (value) {
        if (!value) { return false; }
        var picked = new Date(value + 'T12:00:00');
        if (isNaN(picked.getTime())) { return false; }
        var today = new Date();
        today.setHours(0, 0, 0, 0);
        if (picked < today) { return false; }
        return picked.getDay() !== CLOSED_WEEKDAY;
      },
      message: 'Please choose a date from today onwards, Tuesday through Sunday — we are closed on Mondays.'
    },
    'quantity': {
      label: 'Number of items',
      test: function (value) {
        var n = Number(value);
        return isFinite(n) && Number.isInteger(n) && n >= 1 && n <= 200;
      },
      message: 'Please enter a whole number of items between 1 and 200.'
    },
    'item-details': {
      label: 'Order details',
      test: function (value) { return value.trim().length >= 10; },
      message: 'Please tell us what you would like to order — at least 10 characters so our bakers know what to prepare.'
    }
  };

  /* OBJECT 2 — which fields currently show an error, so a field can be
     cleared the moment the visitor fixes it rather than only on submit. */
  var errorState = {};

  function fieldById(id) { return document.getElementById(id); }

  function wrapperFor(field) {
    return field.closest('.field') || field.parentNode;
  }

  /* ------------------------------------------------------------------------
     Showing and clearing one field's error
     ---------------------------------------------------------------------- */

  function showError(id, message) {
    var field = fieldById(id);
    if (!field) { return; }

    var wrapper = wrapperFor(field);
    var errorId = id + '-error';
    var errorEl = document.getElementById(errorId);

    if (!errorEl) {
      errorEl = document.createElement('p');
      errorEl.className = 'field-error';
      errorEl.id = errorId;
      errorEl.setAttribute('role', 'alert');
      wrapper.appendChild(errorEl);
    }

    errorEl.textContent = message;
    field.setAttribute('aria-invalid', 'true');

    // Point the field at its error text without losing the help text that
    // is already described by aria-describedby.
    var describedBy = (field.getAttribute('aria-describedby') || '').split(/\s+/).filter(Boolean);
    if (describedBy.indexOf(errorId) === -1) {
      describedBy.push(errorId);
      field.setAttribute('aria-describedby', describedBy.join(' '));
    }

    errorState[id] = true;
  }

  function clearError(id) {
    var field = fieldById(id);
    if (!field) { return; }

    var errorId = id + '-error';
    var errorEl = document.getElementById(errorId);
    if (errorEl) { errorEl.remove(); }

    field.removeAttribute('aria-invalid');
    var describedBy = (field.getAttribute('aria-describedby') || '')
      .split(/\s+/).filter(function (token) { return token && token !== errorId; });
    if (describedBy.length) {
      field.setAttribute('aria-describedby', describedBy.join(' '));
    } else {
      field.removeAttribute('aria-describedby');
    }

    delete errorState[id];
  }

  function checkField(id) {
    var rule = RULES[id];
    var field = fieldById(id);
    if (!rule || !field) { return true; }

    var value = field.value;
    if (rule.optional && value.trim() === '') {
      clearError(id);
      return true;
    }
    if (rule.test(value)) {
      clearError(id);
      return true;
    }
    showError(id, rule.message);
    return false;
  }

  /* ------------------------------------------------------------------------
     Whole-form validation
     ---------------------------------------------------------------------- */

  function setStatus(kind, text) {
    var status = document.getElementById('form-status');
    if (!status) { return; }
    status.className = 'form-status form-status--' + kind;
    status.textContent = text;
    status.hidden = false;
  }

  function clearStatus() {
    var status = document.getElementById('form-status');
    if (!status) { return; }
    status.hidden = true;
    status.textContent = '';
  }

  function validateForm() {
    var failed = [];
    Object.keys(RULES).forEach(function (id) {
      if (!checkField(id)) { failed.push(id); }
    });
    return failed;
  }

  form.addEventListener('submit', function (event) {
    var failed = validateForm();

    if (failed.length) {
      // Stop the submission. Nothing already typed is touched, so the
      // visitor can correct one field and try again.
      event.preventDefault();

      setStatus('error', failed.length === 1
        ? 'One field needs attention before we can send your request.'
        : failed.length + ' fields need attention before we can send your request.');

      var first = fieldById(failed[0]);
      if (first) { first.focus(); }
      return;
    }

    // There is no server behind this form — the site is static — so rather
    // than post to a URL that would 404, confirm on the page and clear the
    // saved list now that it has been turned into a request.
    event.preventDefault();

    var summary = NSB.countItems() > 0
      ? ' We have your list of ' + NSB.countItems() +
        (NSB.countItems() === 1 ? ' item' : ' items') + '.'
      : '';

    setStatus('success',
      'Thank you — your pre-order request has been prepared.' + summary +
      ' We reply to every request by email within one business day.');

    NSB.clearPicks();
    document.getElementById('form-status').focus();
  });

  /* Re-check a field as soon as the visitor edits it, but only once it has
     already failed — nobody wants an error while they are still typing the
     first character of their name. */
  Object.keys(RULES).forEach(function (id) {
    var field = fieldById(id);
    if (!field) { return; }

    field.addEventListener('input', function () {
      if (errorState[id]) {
        checkField(id);
        if (!Object.keys(errorState).length) { clearStatus(); }
      }
    });

    field.addEventListener('blur', function () {
      if (field.value.trim() !== '') { checkField(id); }
    });
  });

  /* ------------------------------------------------------------------------
     Pre-fill from the saved pickup list

     Only fills a field that is still empty. On a return visit the visitor's
     own words matter more than our generated text, so once they have typed
     something we leave it alone.
     ---------------------------------------------------------------------- */

  function prefillOrderDetails() {
    var details = fieldById('item-details');
    var rows = NSB.getPicks();
    if (!details || !rows.length) { return false; }
    if (details.value.trim() !== '') { return false; }

    details.value = NSB.toOrderText();
    return true;
  }

  function prefillQuantity() {
    var quantity = fieldById('quantity');
    var count = NSB.countItems();
    if (!quantity || count < 1) { return false; }
    // 1 is the markup's default value, so treat it as "untouched".
    if (quantity.value !== '' && quantity.value !== '1') { return false; }

    quantity.value = String(count);
    return true;
  }

  function prefillRequestType() {
    var rows = NSB.getPicks();
    var wanted = rows.length ? NSB.suggestedRequestType() : NSB.getPrefs().requestType;
    if (!wanted) { return false; }

    var radio = form.querySelector('input[name="request-type"][value="' + wanted + '"]');
    if (!radio || radio.checked) { return false; }
    radio.checked = true;
    return true;
  }

  function prefillPickupDate() {
    var date = fieldById('pickup-date');
    var saved = NSB.getPrefs().pickupDate;
    if (!date || !saved || date.value) { return false; }

    // Never restore a date that has since passed.
    var picked = new Date(saved + 'T12:00:00');
    var today = new Date();
    today.setHours(0, 0, 0, 0);
    if (isNaN(picked.getTime()) || picked < today) { return false; }

    date.value = saved;
    return true;
  }

  function announcePrefill(filledOrder) {
    var banner = document.getElementById('prefill-note');
    if (!banner) { return; }
    if (!filledOrder) { banner.hidden = true; return; }

    banner.hidden = false;
    banner.textContent = 'We filled in the ' + NSB.countItems() +
      (NSB.countItems() === 1 ? ' item' : ' items') +
      ' you saved on the products page. Edit the list below if anything has changed.';
  }

  function prefill() {
    var filledOrder = prefillOrderDetails();
    prefillQuantity();
    prefillRequestType();
    prefillPickupDate();
    announcePrefill(filledOrder);
  }

  /* The markup carries a min date so the browser's own date picker greys
     out the past, but a date typed into HTML goes stale the day after it
     is written. Refresh it to today on every load so the two layers of
     validation never disagree. */
  function refreshMinDate() {
    var date = fieldById('pickup-date');
    if (!date) { return; }
    var now = new Date();
    var iso = now.getFullYear() + '-' +
      String(now.getMonth() + 1).padStart(2, '0') + '-' +
      String(now.getDate()).padStart(2, '0');
    date.setAttribute('min', iso);
  }

  refreshMinDate();

  /* Remember the two non-personal choices for next time. Name, email and
     phone are never written to storage. */
  var pickupDate = fieldById('pickup-date');
  if (pickupDate) {
    pickupDate.addEventListener('change', function () {
      NSB.savePref('pickupDate', pickupDate.value);
    });
  }

  Array.prototype.forEach.call(
    form.querySelectorAll('input[name="request-type"]'),
    function (radio) {
      radio.addEventListener('change', function () {
        if (radio.checked) { NSB.savePref('requestType', radio.value); }
      });
    }
  );

  /* Deliberately deferred to the load event rather than run immediately.

     On a reload the browser restores whatever the visitor had already
     typed into the form, and it does that *after* this script first runs.
     Pre-filling straight away therefore looked at an empty textarea,
     filled it, and announced "we filled in your saved items" — and then
     the browser quietly replaced the field with the visitor's own text,
     leaving a banner that claimed something untrue. Waiting for load means
     the empty check is made against the values actually in the form. */
  if (document.readyState === 'complete') {
    prefill();
  } else {
    window.addEventListener('load', prefill);
  }
})(window.NSB);
