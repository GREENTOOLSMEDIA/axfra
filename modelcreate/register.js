(() => {
  const form = document.getElementById('register-form');
  const status = document.getElementById('register-status');
  const submit = document.getElementById('register-submit');
  const endpoint = window.AXFRA_REGISTER_ENDPOINT;
  if (!form || !status || !submit) return;
  if (!endpoint) {
    submit.disabled = true;
    status.textContent = 'Registro en preparación. Todavía no se reciben correos.';
    return;
  }
  let sending = false;
  let registered = false;
  const originalLabel = submit.textContent;
  const originalStyle = submit.getAttribute('style');
  function setButton(label, inverted) {
    submit.textContent = label;
    if (originalStyle === null) submit.removeAttribute('style');
    else submit.setAttribute('style', originalStyle);
    if (inverted) {
      submit.style.setProperty('background', '#091114', 'important');
      submit.style.setProperty('color', '#65e7ef', 'important');
      submit.style.setProperty('border', '1px solid #65e7ef', 'important');
      submit.style.setProperty('opacity', '1', 'important');
    }
  }
  function showStatus(message, success = false) {
    status.textContent = message;
    status.style.setProperty('color', success ? '#86efac' : '#dce5e9', 'important');
    status.style.setProperty('font-size', '14px', 'important');
    status.style.setProperty('margin-top', '12px');
    status.style.setProperty('font-weight', success ? '600' : '400');
  }
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (sending || registered || !form.reportValidity()) return;
    sending = true;
    submit.disabled = true;
    setButton('ENVIANDO…', true);
    showStatus('Estamos procesando tu solicitud…');
    try {
      const body = new URLSearchParams({
        full_name: form.elements.namedItem('full_name').value.trim(),
        country: form.elements.namedItem('country').value,
        phone: form.elements.namedItem('phone').value.trim(),
        adult: String(form.elements.namedItem('adult').checked),
        website: form.elements.namedItem('website').value,
        email: form.elements.namedItem('email').value.trim(),
        consent: String(form.elements.namedItem('consent').checked),
        source: 'modelcreate-prelaunch'
      });
      const response = await fetch(endpoint, {
        method: 'POST',
        body,
        credentials: 'omit',
        redirect: 'follow'
      });
      if (!response.ok) throw new Error('HTTP ' + response.status);
      const result = await response.json();
      if (result.ok !== true || result.version !== '2.0') throw new Error(result.error || 'invalid_response');
      registered = true;
      setButton('✓ REGISTRO CONFIRMADO', true);
      showStatus('✓ Tu solicitud de registro ha sido recibida correctamente. ¡Gracias por ser parte de AXFRA!', true);
      form.reset();
    } catch (error) {
      setButton(originalLabel, false);
      showStatus('No pudimos confirmar el registro. Intenta nuevamente.');
    } finally {
      sending = false;
      submit.disabled = registered;
    }
  });
})();
