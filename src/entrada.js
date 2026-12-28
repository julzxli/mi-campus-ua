// login.jsp abre una ventana emergente y cierra la pestaña a los 500 ms.
// En el celular eso deja al estudiante sin nada, así que seguimos en la misma pestaña.
(() => {
  window.name = 'miVortal';
  window.close = () => {};
  window.open = (url) => { location.replace(url); return window; };
})();
