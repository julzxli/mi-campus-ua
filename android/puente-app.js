// Hace de "navegador" para la interfaz: guarda los ajustes en el propio celular.
// Va dentro de una función; define `UAX_API` antes de cargar src/lib/base.js.
const UAX_API = (() => {
  const P = 'mi-campus:', oyentes = [];
  const lee = (k) => { try { const v = localStorage.getItem(P + k); return v == null ? undefined : JSON.parse(v); } catch { return undefined; } };
  const avisar = (ch) => oyentes.forEach((f) => f(ch, 'local'));
  addEventListener('storage', (e) => { if (e.key?.startsWith(P)) avisar({ [e.key.slice(P.length)]: { get newValue() { return e.newValue == null ? undefined : JSON.parse(e.newValue); } } }); });
  return {
    storage: {
      local: {
        get: async (ks) => Object.fromEntries([ks].flat().map((k) => [k, lee(k)]).filter(([, v]) => v !== undefined)),
        set: async (o) => { const ch = {}; for (const [k, v] of Object.entries(o)) { localStorage.setItem(P + k, JSON.stringify(v)); ch[k] = { newValue: v }; } avisar(ch); }
      },
      onChanged: { addListener: (f) => oyentes.push(f) }
    },
    runtime: { openOptionsPage() {} }
  };
})();
