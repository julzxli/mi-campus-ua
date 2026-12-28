(() => {
  const { h } = UAX, enPanel = location.search === '?popup', p = document.querySelector('#p');
  if (enPanel) document.body.className = 'chico';
  document.head.append(h('style', {}, UAX.CSS)); UAX.ponerFuentes();
  const pintar = async () => {
    const a = await UAX.leer(), y = p.firstChild?.scrollTop ?? 0;
    const app = h('div', { class: 'app' }, h('div', { class: 'cab' }, UAX.avatar(a), h('div', { class: 't' }, h('b', {}, 'Mi Campus UA'))),
      h('div', { class: 'cuerpo' }, h('a', { class: 'btn p ancho', href: UAX.ENTRAR, target: '_blank' }, 'Entrar al Campus'), UAX.ajustes(a, { enPanel, alternar: () => UAX.guardar({ on: !a.on }) })));
    app.querySelector('.cuerpo').style.maxWidth = '620px';
    UAX.vestir(app, a); p.replaceChildren(app); app.scrollTop = y;
  };
  UAX.api.storage.onChanged.addListener(pintar); pintar();
})();
