/* ==========================================================================
   RapidFlow Plumbing — site behaviour
   Vanilla JS, no dependencies. Loaded with `defer` on every page.

   1. Footer year
   2. Mobile menu
   3. Accordion (pricing FAQ)
   4. ZIP checker (service areas)
   5. Dispatch form (dispatch)
   ========================================================================== */

/* Supabase project that stores dispatch requests.
   The anon key is a public, insert-only key (see supabase/migrations). */
const SUPABASE_URL = 'https://gckhkajahrmdoeebbtel.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imdja2hrYWphaHJtZG9lZWJidGVsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc2NTgyNDEsImV4cCI6MjExMzIzNDI0MX0.cXk_Rt8epV0Di8friWLphFGBsPpCJNr0p5vUTUL_yUY';

const ICON_CHECK = '<svg class=\"icon notice__icon icon-fixed\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" aria-hidden=\"true\"><circle cx=\"12\" cy=\"12\" r=\"10\"/><path d=\"m9 12 2 2 4-4\"/></svg>';
const ICON_X = '<svg class=\"icon notice__icon icon-fixed\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" aria-hidden=\"true\"><circle cx=\"12\" cy=\"12\" r=\"10\"/><path d=\"m15 9-6 6\"/><path d=\"m9 9 6 6\"/></svg>';

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ));
}


/* 1. Footer year ----------------------------------------------------------- */

$$('[data-year]').forEach((el) => {
  el.textContent = new Date().getFullYear();
});


/* 2. Mobile menu ----------------------------------------------------------- */

(function initMobileMenu() {
  const toggle = $('#menu-toggle');
  const menu = $('#mobile-nav');
  if (!toggle || !menu) return;

  const iconOpen = $('[data-icon-open]', toggle);
  const iconClose = $('[data-icon-close]', toggle);

  function setOpen(open) {
    menu.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    iconOpen.hidden = open;
    iconClose.hidden = !open;
  }

  toggle.addEventListener('click', () => setOpen(menu.hidden));
  $$('a', menu).forEach((link) => link.addEventListener('click', () => setOpen(false)));
  $('.logo')?.addEventListener('click', () => setOpen(false));
})();


/* 3. Accordion ------------------------------------------------------------- */

(function initAccordions() {
  $$('[data-accordion]').forEach((accordion) => {
    const items = $$('.accordion__item', accordion);
    const triggers = items.map((item) => $('.accordion__trigger', item));

    function setItem(item, open) {
      const trigger = $('.accordion__trigger', item);
      const content = $('.accordion__content', item);
      const state = open ? 'open' : 'closed';

      item.dataset.state = state;
      trigger.setAttribute('aria-expanded', String(open));

      if (open) {
        content.hidden = false;
        content.style.setProperty('--accordion-content-height', content.scrollHeight + 'px');
        content.dataset.state = 'open';
      } else {
        content.style.setProperty('--accordion-content-height', content.offsetHeight + 'px');
        content.dataset.state = 'closed';
        content.addEventListener('animationend', function hide() {
          content.removeEventListener('animationend', hide);
          if (content.dataset.state === 'closed') content.hidden = true;
        });
      }
    }

    items.forEach((item) => {
      $('.accordion__trigger', item).addEventListener('click', () => {
        const willOpen = item.dataset.state !== 'open';
        // Single mode: opening one closes the others. Clicking the open one closes it.
        items.forEach((other) => {
          if (other !== item && other.dataset.state === 'open') setItem(other, false);
        });
        setItem(item, willOpen);
      });
    });

    // Arrow keys / Home / End move focus between questions
    triggers.forEach((trigger, index) => {
      trigger.addEventListener('keydown', (event) => {
        const last = triggers.length - 1;
        const target = {
          ArrowDown: index === last ? 0 : index + 1,
          ArrowUp: index === 0 ? last : index - 1,
          Home: 0,
          End: last,
        }[event.key];
        if (target === undefined) return;
        event.preventDefault();
        triggers[target].focus();
      });
    });
  });
})();


/* 4. ZIP checker ----------------------------------------------------------- */

(function initZipChecker() {
  const form = $('#zip-form');
  const table = $('#zip-table');
  if (!form || !table) return;

  const input = $('#zip');
  const button = $('#zip-submit');
  const result = $('#zip-result');
  const iconSearch = $('[data-zip-icon-search]', button);
  const iconLoading = $('[data-zip-icon-loading]', button);
  const label = $('[data-zip-label]', button);

  // The "Average arrival by area" table is the single source of truth.
  const areas = $$('tbody tr', table).map((row) => {
    const cells = $$('td', row).map((td) => td.textContent.trim());
    return { zip: cells[0], area: cells[1], avgArrival: cells[2], served: row.dataset.served !== 'false' };
  });

  function setChecking(checking) {
    button.disabled = checking;
    iconSearch.hidden = checking;
    iconLoading.hidden = !checking;
    label.textContent = checking ? 'Checking…' : 'Check';
  }

  function showSuccess(zip, area, avg) {
    result.innerHTML =
      '<div role="status" class="notice notice--success">' +
        ICON_CHECK +
        '<div>' +
          '<p class="notice__title">Yes — we serve ' + escapeHtml(zip) + ' (' + escapeHtml(area) + ').</p>' +
          '<p class="notice__text">Average arrival time in your area: <strong>' + escapeHtml(avg) + '</strong>. Call now and we dispatch immediately.</p>' +
        '</div>' +
      '</div>';
  }

  function showFail(zip) {
    const message = zip.length === 5 ? "Sorry — we don't cover " + zip + ' yet.' : 'Enter a 5-digit ZIP code.';
    result.innerHTML =
      '<div role="status" class="notice notice--error">' +
        ICON_X +
        '<div>' +
          '<p class="notice__title">' + escapeHtml(message) + '</p>' +
          '<p class="notice__text">We cover the greater Austin area. Call us anyway — for major emergencies we sometimes make exceptions.</p>' +
        '</div>' +
      '</div>';
  }

  input.addEventListener('input', () => {
    input.value = input.value.replace(/\D/g, '');
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const zip = input.value.trim();

    if (!/^\d{5}$/.test(zip)) {
      showFail(zip);
      return;
    }

    setChecking(true);
    result.innerHTML = '';
    window.setTimeout(() => {
      const found = areas.find((a) => a.zip === zip);
      if (found && found.served) showSuccess(zip, found.area, found.avgArrival);
      else showFail(zip);
      setChecking(false);
    }, 600);
  });
})();


/* 5. Dispatch form --------------------------------------------------------- */

(function initDispatchForm() {
  const form = $('#dispatch-form');
  if (!form) return;

  const success = $('#dispatch-success');
  const errorBanner = $('#dispatch-error');
  const submit = $('#dispatch-submit');
  const spinner = $('[data-submit-spinner]', submit);
  const submitLabel = $('[data-submit-label]', submit);
  const waterSwitch = $('#water-running');
  const typeSelect = $('#emergency-type');

  const fields = {
    name: $('#name'),
    phone: $('#phone'),
    address: $('#address'),
    'emergency-type': typeSelect,
    description: $('#description'),
  };

  function validate() {
    const errors = {};
    if (fields.name.value.trim().length < 2) errors.name = 'Enter your name.';
    if (!/^[+\d][\d\s\-().]{6,24}$/.test(fields.phone.value.trim())) errors.phone = 'Enter a valid phone number.';
    if (fields.address.value.trim().length < 5) errors.address = 'Enter the service address.';
    if (!typeSelect.value) errors['emergency-type'] = 'Pick the emergency type.';
    if (fields.description.value.trim().length === 0) errors.description = "Tell us what's happening.";
    return errors;
  }

  function showError(key, message) {
    const field = fields[key];
    const error = $('#' + key + '-error');
    field.setAttribute('aria-invalid', 'true');
    error.textContent = message;
    error.hidden = false;
  }

  function clearError(key) {
    const field = fields[key];
    const error = $('#' + key + '-error');
    field.removeAttribute('aria-invalid');
    error.textContent = '';
    error.hidden = true;
  }

  Object.keys(fields).forEach((key) => {
    const field = fields[key];
    field.addEventListener(field.tagName === 'SELECT' ? 'change' : 'input', () => clearError(key));
  });

  typeSelect.addEventListener('change', () => {
    typeSelect.classList.toggle('is-empty', !typeSelect.value);
  });

  waterSwitch.addEventListener('click', () => {
    waterSwitch.setAttribute('aria-checked', String(waterSwitch.getAttribute('aria-checked') !== 'true'));
  });

  function setSubmitting(submitting) {
    submit.disabled = submitting;
    spinner.hidden = !submitting;
    submitLabel.textContent = submitting ? 'Sending…' : 'Send Dispatch Request';
  }

  async function saveRequest() {
    if (!SUPABASE_URL || !SUPABASE_ANON_KEY) throw new Error('missing config');

    const response = await fetch(SUPABASE_URL + '/rest/v1/dispatch_requests', {
      method: 'POST',
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: 'Bearer ' + SUPABASE_ANON_KEY,
        'Content-Type': 'application/json',
        Prefer: 'return=minimal',
      },
      body: JSON.stringify({
        name: fields.name.value.trim(),
        phone: fields.phone.value.trim(),
        address: fields.address.value.trim(),
        emergency_type: typeSelect.value,
        description: fields.description.value.trim(),
        water_running: waterSwitch.getAttribute('aria-checked') === 'true',
      }),
    });

    if (!response.ok) throw new Error('request failed: ' + response.status);
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();

    const errors = validate();
    if (Object.keys(errors).length > 0) {
      Object.keys(fields).forEach((key) => (errors[key] ? showError(key, errors[key]) : clearError(key)));
      return;
    }

    setSubmitting(true);
    errorBanner.hidden = true;
    try {
      await saveRequest();
      form.hidden = true;
      success.hidden = false;
    } catch (err) {
      errorBanner.hidden = false;
    } finally {
      setSubmitting(false);
    }
  });
})();
