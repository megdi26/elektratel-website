// Progressive enhancement for the forms. Without JavaScript the form still posts and the server redirects.
(function () {
  var fallback = 'Uw bericht kon niet worden verzonden. Probeer het later opnieuw, of mail naar bahri@elektratel.com of bel 06 46 99 75 96.';
  function clearErrors(form) {
    form.querySelectorAll('.field-error').forEach(function (e) { e.remove(); });
    form.querySelectorAll('[aria-invalid]').forEach(function (e) { e.removeAttribute('aria-invalid'); e.removeAttribute('aria-describedby'); });
  }
  function showError(form, name, msg) {
    var el = form.querySelector('[name="' + name + '"]');
    if (!el) return;
    var target = name === 'diensten' ? form.querySelector('fieldset') : el;
    var id = (el.id || name) + '-error';
    var p = document.createElement('p'); p.className = 'field-error'; p.id = id; p.textContent = msg;
    var host = name === 'privacy' ? el.closest('.field') : (target.closest('.field') || target.parentNode);
    host.appendChild(p);
    target.setAttribute('aria-invalid', 'true');
    target.setAttribute('aria-describedby', id);
  }
  function clientCheck(form) {
    var errors = {};
    form.querySelectorAll('[required]').forEach(function (el) {
      if (el.type === 'checkbox' ? !el.checked : !el.value.trim()) errors[el.name] = el.name === 'privacy' ? 'Ga akkoord met de privacyverklaring om te versturen.' : 'Dit veld is verplicht.';
      else if (el.type === 'email' && !/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(el.value.trim())) errors[el.name] = 'Vul een geldig e-mailadres in.';
    });
    var group = form.querySelector('[data-group-required]');
    if (group && !group.querySelector('input:checked')) errors.diensten = 'Kies minimaal één dienst.';
    return errors;
  }
  document.querySelectorAll('form.js-form').forEach(function (form) {
    var status = form.querySelector('.form-status');
    var button = form.querySelector('button[type="submit"]');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      clearErrors(form);
      status.className = 'form-status'; status.textContent = '';
      var errs = clientCheck(form);
      var names = Object.keys(errs);
      if (names.length) {
        names.forEach(function (n) { showError(form, n, errs[n]); });
        status.className = 'form-status error'; status.textContent = 'Controleer de gemarkeerde velden.';
        var first = form.querySelector('[aria-invalid="true"]'); if (first) first.focus();
        return;
      }
      button.disabled = true; button.textContent = 'Bezig met versturen…';
      fetch(form.action, { method: 'POST', body: new FormData(form), headers: { accept: 'application/json' } })
        .then(function (r) { return r.json().catch(function () { return { ok: false }; }).then(function (b) { return { status: r.status, body: b }; }); })
        .then(function (res) {
          if (res.status === 200 && res.body.ok === true) {
            form.querySelectorAll('.field, .form-row, .note, .cf-turnstile, button, .hint').forEach(function (el) { el.hidden = true; });
            status.className = 'form-status success'; status.textContent = form.dataset.success;
            status.focus();
            return;
          }
          if (res.body.errors) Object.keys(res.body.errors).forEach(function (n) { showError(form, n, res.body.errors[n]); });
          status.className = 'form-status error';
          status.textContent = (res.body.message ? res.body.message + ' ' : '') + (res.status >= 500 || res.status === 429 ? fallback : '');
          status.focus();
          if (window.turnstile) window.turnstile.reset();
        })
        .catch(function () { status.className = 'form-status error'; status.textContent = fallback; status.focus(); })
        .finally(function () { if (!status.classList.contains('success')) { button.disabled = false; button.textContent = button.dataset.label; } });
    });
    button.dataset.label = button.textContent;
  });
})();
