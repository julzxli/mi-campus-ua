const api = globalThis.browser ?? globalThis.chrome;
const HOST = 'campusit.uniatlantico.edu.co';
const HORAS = 12;

// Opcional (apagado de fábrica): da fecha de vencimiento a la cookie de sesión para que
// el navegador no la borre al cerrarse. La extensión no copia ni guarda su valor.
async function conservar(c) {
  if (c.domain !== HOST || c.name !== 'JSESSIONID' || !c.session) return;
  const { recordar } = await api.storage.local.get('recordar');
  if (!recordar) return;
  await api.cookies.set({
    url: `https://${HOST}${c.path}`, name: c.name, value: c.value, path: c.path,
    secure: c.secure, httpOnly: c.httpOnly, sameSite: c.sameSite, storeId: c.storeId,
    expirationDate: Math.floor(Date.now() / 1000) + HORAS * 3600
  });
}

async function volverTemporales() {
  for (const c of await api.cookies.getAll({ domain: HOST, name: 'JSESSIONID' })) {
    if (c.session) continue;
    await api.cookies.set({
      url: `https://${HOST}${c.path}`, name: c.name, value: c.value, path: c.path,
      secure: c.secure, httpOnly: c.httpOnly, sameSite: c.sameSite, storeId: c.storeId
    });
  }
}

api.cookies.onChanged.addListener(({ removed, cookie }) => { if (!removed) conservar(cookie); });
api.storage.onChanged.addListener(async (ch) => {
  if (!ch.recordar) return;
  if (!ch.recordar.newValue) return volverTemporales();
  for (const c of await api.cookies.getAll({ domain: HOST, name: 'JSESSIONID' })) conservar(c);
});
