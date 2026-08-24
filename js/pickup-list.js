/* ==========================================================================
   North Star Bakery — pickup list feature
   Touchstone 4

   Runs on every page, but only builds what the page actually contains:

   - all pages      : the header badge showing how many items are saved
   - products.html  : an "Add to list" button on each product card, plus
                      the pickup list panel with quantities and a subtotal

   The buttons are created here rather than written into the HTML, so a
   visitor whose JavaScript fails never sees a control that cannot work.
   ========================================================================== */

(function (NSB) {
  'use strict';

  if (!NSB) { return; }

  /* ------------------------------------------------------------------------
     Header badge — present on all four pages
     ---------------------------------------------------------------------- */

  function renderBadge() {
    var badge = document.querySelector('.pickup-badge');
    if (!badge) { return; }

    var count = NSB.countItems();
    var countEl = badge.querySelector('.pickup-badge__count');
    var labelEl = badge.querySelector('.pickup-badge__label');

    if (count === 0) {
      badge.hidden = true;
      return;
    }

    badge.hidden = false;
    if (countEl) { countEl.textContent = String(count); }

    /* The visible label is deliberately one short word — the badge sits in
       an already-busy header, and a longer phrase pushed the navigation
       onto a second row. The full sentence goes to assistive technology
       instead, so nothing is lost for a screen reader. */
    if (labelEl) { labelEl.textContent = 'saved'; }
    badge.setAttribute('aria-label',
      count + (count === 1 ? ' item' : ' items') +
      ' saved for pre-order. Open the pre-order form.');
  }

  /* ------------------------------------------------------------------------
     Add / remove buttons on the product cards
     ---------------------------------------------------------------------- */

  function buildCardButtons() {
    var cards = document.querySelectorAll('.card[data-product-id]');
    if (!cards.length) { return; }

    Array.prototype.forEach.call(cards, function (card) {
      var id = card.getAttribute('data-product-id');
      if (!NSB.findProduct(id)) { return; }

      var button = document.createElement('button');
      button.type = 'button';
      button.className = 'btn btn--add card__action';
      button.setAttribute('data-add', id);
      card.appendChild(button);

      button.addEventListener('click', function () {
        if (NSB.hasPick(id)) {
          NSB.removePick(id);
        } else {
          NSB.addPick(id);
        }
        // Keep focus on the button so a keyboard user is not thrown to the
        // top of the page when the panel below re-renders.
        button.focus();
      });
    });
  }

  function renderCardButtons() {
    var buttons = document.querySelectorAll('[data-add]');
    Array.prototype.forEach.call(buttons, function (button) {
      var id = button.getAttribute('data-add');
      var product = NSB.findProduct(id);
      var added = NSB.hasPick(id);

      button.classList.toggle('btn--added', added);
      button.classList.toggle('btn--primary', !added);
      button.textContent = added ? 'On your list ✓' : 'Add to pickup list';
      button.setAttribute('aria-pressed', added ? 'true' : 'false');
      button.setAttribute('aria-label',
        (added ? 'Remove ' : 'Add ') + product.name +
        (added ? ' from your pickup list' : ' to your pickup list'));
    });
  }

  /* ------------------------------------------------------------------------
     The pickup list panel
     ---------------------------------------------------------------------- */

  /* Every control in the panel carries a stable data-focus-key. Changing
     the list re-renders the whole panel, which destroys the button that
     was just clicked — without these keys the keyboard focus would jump
     back to the top of the document on every quantity change. */
  function makeQtyButton(symbol, label, focusKey, onClick) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'qty__btn';
    b.textContent = symbol;
    b.setAttribute('aria-label', label);
    b.setAttribute('data-focus-key', focusKey);
    b.addEventListener('click', onClick);
    return b;
  }

  function buildRow(row) {
    var li = document.createElement('li');
    li.className = 'pickup-item';

    var head = document.createElement('div');
    head.className = 'pickup-item__head';

    var name = document.createElement('span');
    name.className = 'pickup-item__name';
    name.textContent = row.product.name;
    head.appendChild(name);

    var price = document.createElement('span');
    price.className = 'price';
    price.textContent =
      (row.product.priceIsMinimum ? 'from ' : '') +
      NSB.formatMoney(row.product.price * row.qty);
    head.appendChild(price);

    li.appendChild(head);

    var controls = document.createElement('div');
    controls.className = 'pickup-item__controls';

    var qty = document.createElement('div');
    qty.className = 'qty';
    qty.appendChild(makeQtyButton('−', 'Reduce quantity of ' + row.product.name,
      'minus:' + row.product.id, function () {
        if (row.qty <= 1) {
          NSB.removePick(row.product.id);
        } else {
          NSB.setQty(row.product.id, row.qty - 1);
        }
      }));

    var qtyValue = document.createElement('span');
    qtyValue.className = 'qty__value';
    qtyValue.textContent = String(row.qty);
    qtyValue.setAttribute('aria-live', 'polite');
    qtyValue.setAttribute('aria-label', row.qty + ' of ' + row.product.name);
    qty.appendChild(qtyValue);

    qty.appendChild(makeQtyButton('+', 'Increase quantity of ' + row.product.name,
      'plus:' + row.product.id, function () {
        NSB.setQty(row.product.id, row.qty + 1);
      }));
    controls.appendChild(qty);

    var remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'pickup-item__remove';
    remove.textContent = 'Remove';
    remove.setAttribute('aria-label', 'Remove ' + row.product.name + ' from your pickup list');
    remove.setAttribute('data-focus-key', 'remove:' + row.product.id);
    remove.addEventListener('click', function () { NSB.removePick(row.product.id); });
    controls.appendChild(remove);

    li.appendChild(controls);

    if (row.product.notice) {
      var notice = document.createElement('p');
      notice.className = 'pickup-item__notice';
      notice.textContent = 'Needs ' + row.product.notice + ' notice';
      li.appendChild(notice);
    }

    return li;
  }

  function renderPanel() {
    var panel = document.querySelector('#pickup-panel');
    if (!panel) { return; }

    var rows = NSB.getPicks();
    panel.innerHTML = '';

    var heading = document.createElement('h3');
    heading.textContent = 'Your pickup list';
    panel.appendChild(heading);

    if (!rows.length) {
      var empty = document.createElement('p');
      empty.className = 'pickup-empty';
      empty.textContent = 'Nothing on your list yet. Use the buttons above to add the ' +
        'items you would like to reserve, then take the list to the pre-order form.';
      panel.appendChild(empty);
      return;
    }

    var list = document.createElement('ul');
    list.className = 'pickup-items';
    rows.forEach(function (row) { list.appendChild(buildRow(row)); });
    panel.appendChild(list);

    var total = document.createElement('p');
    total.className = 'pickup-total';
    total.textContent =
      NSB.countItems() + (NSB.countItems() === 1 ? ' item' : ' items') + ' — ' +
      (NSB.subtotalIsEstimate() ? 'from ' : '') + NSB.formatMoney(NSB.subtotal());
    panel.appendChild(total);

    var notice = NSB.noticeRequired();
    if (notice) {
      var warn = document.createElement('p');
      warn.className = 'pickup-notice';
      warn.textContent = 'Your list includes an item that needs ' + notice +
        ' notice, so please choose a pickup date at least that far ahead.';
      panel.appendChild(warn);
    }

    var actions = document.createElement('div');
    actions.className = 'button-row';

    var go = document.createElement('a');
    go.className = 'btn btn--primary';
    go.href = 'contact.html';
    go.textContent = 'Start my pre-order';
    actions.appendChild(go);

    var clear = document.createElement('button');
    clear.type = 'button';
    clear.className = 'btn btn--ghost';
    clear.textContent = 'Clear list';
    clear.setAttribute('data-focus-key', 'clear');
    clear.addEventListener('click', function () { NSB.clearPicks(); });
    actions.appendChild(clear);

    panel.appendChild(actions);

    if (!NSB.canStore) {
      var warning = document.createElement('p');
      warning.className = 'pickup-notice';
      warning.textContent = 'Your browser is not saving site data, so this list will ' +
        'be lost if you leave the page. You can still copy it into the pre-order form.';
      panel.appendChild(warning);
    }
  }

  /* ------------------------------------------------------------------------
     Wiring
     ---------------------------------------------------------------------- */

  /* Re-render, then put keyboard focus back where the visitor left it.
     If the control they used has gone — they removed the last of an item,
     so its +/− buttons no longer exist — fall back to the panel itself so
     focus lands next to where the change happened rather than at the top
     of the page. */
  function renderAll() {
    var previousKey = document.activeElement
      && document.activeElement.getAttribute
      && document.activeElement.getAttribute('data-focus-key');

    renderBadge();
    renderCardButtons();
    renderPanel();

    if (!previousKey) { return; }

    var restored = document.querySelector('[data-focus-key="' + previousKey + '"]');
    if (restored) {
      restored.focus();
      return;
    }

    var panel = document.querySelector('#pickup-panel');
    if (panel) {
      panel.setAttribute('tabindex', '-1');
      panel.focus();
    }
  }

  function init() {
    buildCardButtons();
    NSB.onChange(renderAll);
    renderAll();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window.NSB);
