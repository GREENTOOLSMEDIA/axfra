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
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (sending || !form.reportValidity()) return;
    sending = true;
    submit.disabled = true;
    status.textContent = 'Enviando…';
    try {
      const body = new URLSearchParams({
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
      if (result.ok !== true) throw new Error(result.error || 'invalid_response');
      status.textContent = 'Solicitud de registro recibida. Gracias por tu interés.';
      form.reset();
    } catch (error) {
      status.textContent = 'No pudimos confirmar el registro. Intenta nuevamente.';
    } finally {
      sending = false;
      submit.disabled = false;
    }
  });
})();
