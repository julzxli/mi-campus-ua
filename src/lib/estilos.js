UAX.CSS = `
*,*::before,*::after{box-sizing:border-box}
.app{position:absolute;inset:0;font:400 var(--letra)/1.5 var(--fuente);color:var(--texto);background:var(--fondo);overflow:auto;-webkit-text-size-adjust:100%;scrollbar-color:var(--linea) transparent}
.app.hueco{background:none;overflow:visible;pointer-events:none}.app.hueco>*{pointer-events:auto}
h1,h2,h3,p{margin:0;text-wrap:balance}h1{font-size:1.5em;line-height:1.2}h2{font-size:1.15em;line-height:1.3}h3{font-size:1em}
button,input,select,textarea{font:inherit;color:inherit}button{cursor:pointer;-webkit-tap-highlight-color:transparent}
:focus-visible{outline:3px solid var(--acento);outline-offset:2px}
.ico{width:1.5em;height:1.5em;flex:none;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.redondo{width:44px;height:44px;border-radius:50%;border:0;background:rgba(255,255,255,.18);color:inherit;display:grid;place-items:center;padding:0;flex:none}
.redondo:hover{background:rgba(255,255,255,.3)}
.cab{background:var(--cab);color:#fff;padding:max(10px,env(safe-area-inset-top)) 16px 10px;display:flex;align-items:center;gap:12px}
.cab .t{flex:1;min-width:0}.cab .t b{display:block;font-size:1.1em;line-height:1.25;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}

.saludo{background:var(--cab) var(--dibujo) right center/auto 100% no-repeat;color:#fff;padding:20px 20px 26px;display:flex;gap:16px;align-items:center;border-radius:0 0 var(--radio) var(--radio)}
.saludo>div{min-width:0}.saludo h1{max-width:12em;overflow-wrap:anywhere}.saludo p{max-width:11em}
.foto{width:44px;height:44px;border-radius:50%;object-fit:cover;background:var(--tinte);color:var(--marca);display:grid;place-items:center;font-weight:700;line-height:1;border:2px solid #fff;flex:none;padding:0;overflow:hidden}
.foto img{width:100%;height:100%;object-fit:cover;display:block}.foto.gr{width:76px;height:76px;font-size:1.7em}
.cuerpo{padding:16px;max-width:1080px;margin:0 auto;display:grid;gap:16px;grid-template-columns:minmax(0,1fr)}
.carta{background:var(--carta);border:1px solid var(--linea);border-radius:var(--radio);padding:16px;min-width:0}
.sec{display:grid;gap:10px;grid-template-columns:minmax(0,1fr)}.sec>h2{padding:0 2px}
.modulos{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,8.5em),1fr));gap:10px}
.mod{display:flex;flex-direction:column;align-items:flex-start;gap:10px;text-align:left;background:var(--carta);border:1px solid var(--linea);border-radius:var(--radio);padding:14px;min-height:6.5em;min-width:0;overflow-wrap:anywhere;font-weight:600;line-height:1.25;transition:transform .15s,border-color .15s}
.mod:hover{border-color:var(--marca)}.mod:active{transform:scale(.97)}
.mod .ico{background:var(--tinte);color:var(--marca);width:2.6em;height:2.6em;padding:.55em;border-radius:calc(var(--radio)*.7)}
.mod.gr{background:var(--marca);color:var(--sobre);border-color:var(--marca);min-height:7em;font-size:1.1em}
.nav{display:flex;background:var(--carta);border-top:1px solid var(--linea);padding:4px 4px max(4px,env(safe-area-inset-bottom))}
.nav button{flex:1;min-width:0;border:0;background:none;color:var(--suave);display:grid;justify-items:center;gap:1px;padding:6px 2px;font-size:min(.78em,3.5vw);min-height:54px;border-radius:12px;overflow:hidden}
.nav button[aria-current]{color:var(--marca);background:var(--tinte);font-weight:700}
.lado{background:var(--carta);border-right:1px solid var(--linea);overflow:auto;padding:12px}
.item{display:flex;width:100%;gap:12px;align-items:center;text-align:left;border:0;background:none;padding:10px 12px;border-radius:12px;min-height:46px}
.item:hover{background:var(--tinte)}.item[aria-current]{background:var(--tinte);color:var(--marca);font-weight:700}.item .ico{color:var(--marca)}.item.hijo{padding-left:34px}
.fijo{position:absolute}.arriba{top:0;left:0;right:0}.abajo{bottom:0;left:0;right:0}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:46px;padding:10px 18px;border-radius:calc(var(--radio)*.8);border:1px solid var(--linea);background:var(--carta);color:var(--marca);font-weight:600;text-align:center;line-height:1.25;white-space:pre-line}
.btn:hover{background:var(--tinte)}.btn.p{background:var(--marca);color:var(--sobre);border-color:var(--marca)}.btn.p:hover{filter:brightness(1.12)}.btn.x{color:#b3261e}.btn.ancho{width:100%}
.btn:disabled{opacity:.5;cursor:default}
.enl{border:0;background:none;color:var(--marca);text-decoration:underline;text-underline-offset:3px;padding:8px 2px;min-height:40px;text-align:left}
.campo{display:grid;gap:6px;min-width:0}.rot{color:var(--suave);font-size:.88em}
.ent{width:100%;min-height:48px;padding:10px 12px;border:1px solid var(--suave);border-radius:calc(var(--radio)*.6);background:var(--carta);color:var(--texto);font-size:max(16px,1em);min-width:0}
textarea.ent{min-height:110px}.marca{width:24px;height:24px;accent-color:var(--marca);margin:10px;flex:none}
.ps{display:flex;flex-wrap:wrap;gap:8px;align-items:center;min-width:0}.ps>.tx{white-space:pre-line;overflow-wrap:anywhere;min-width:0}.ps>.ent{flex:1 1 170px}
.ps img.ic{width:24px;height:24px;object-fit:contain}.ps img.ft{max-width:140px;border-radius:10px}
.bien{color:#1c7a3e;font-weight:700}
.kv{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,12.5em),1fr));gap:14px 18px}
.kv>div{display:grid;gap:3px;align-content:start;min-width:0}.kv b{font-weight:600;overflow-wrap:anywhere}
.filas{display:grid;gap:10px;grid-template-columns:repeat(auto-fit,minmax(min(100%,18em),1fr))}
.fila{border:1px solid var(--linea);border-radius:calc(var(--radio)*.8);padding:14px;display:grid;gap:8px;background:var(--fondo);align-content:start}
.fila .cabz{font-weight:700;font-size:1.05em}.par{display:flex;flex-wrap:wrap;justify-content:space-between;gap:14px;align-items:baseline}.par>:last-child{justify-content:flex-end;text-align:right}
.par.ctl{display:grid;gap:4px}.par.ctl>:last-child{justify-content:flex-start;text-align:left}
.tabla{overflow:auto}.tabla table{border-collapse:collapse;width:100%}.tabla th{color:var(--suave);font-weight:600;font-size:.88em;text-align:left;border-bottom:2px solid var(--linea);padding:10px;vertical-align:bottom}
.tabla td{padding:10px;border-bottom:1px solid var(--linea);vertical-align:middle}.tabla tr.g td{background:var(--tinte);font-weight:600}
.nota{display:inline-block;min-width:3em;text-align:center;padding:2px 10px;border-radius:99px;font-weight:700;font-variant-numeric:tabular-nums;background:#dcf3e3;color:#14592d}.nota.baja{background:#fde2df;color:#8f1d15}
.dias{display:grid;grid-template-columns:repeat(auto-fit,minmax(2.25em,1fr));gap:6px;padding:2px}.dias button{min-width:0;min-height:44px;border:1px solid var(--linea);background:var(--carta);border-radius:12px;padding:6px 2px;font-weight:600}
.dias button[aria-pressed=true]{background:var(--marca);color:var(--sobre);border-color:var(--marca)}.dias button[data-n="0"]{color:var(--suave);font-weight:400}.dias button[data-n="0"][aria-pressed=true]{color:var(--sobre)}
.clase{display:flex;flex-wrap:wrap;gap:4px 14px;padding:14px 0;border-bottom:1px solid var(--linea)}.clase:last-child{border:0}.clase>*{flex:1 1 9em;min-width:0;overflow-wrap:anywhere}.clase time{flex:0 0 5.2em;font-weight:700;color:var(--marca);font-variant-numeric:tabular-nums}.clase small{color:var(--suave);font-size:.88em;white-space:pre-line}
.semana{display:grid;grid-template-columns:repeat(var(--n),minmax(0,1fr));gap:10px}.semana .dia{display:grid;gap:8px;align-content:start}.semana .bl{background:var(--tinte);border-radius:12px;padding:10px;font-size:.9em;display:grid;gap:3px;overflow-wrap:anywhere}.semana time{font-weight:700;color:var(--marca)}
.velo{position:absolute;inset:0;background:rgba(10,14,25,.55);display:grid;align-items:end;justify-items:center;z-index:5}
.hoja{background:var(--fondo);color:var(--texto);width:100%;max-width:560px;max-height:92%;overflow:auto;border-radius:var(--radio) var(--radio) 0 0;padding:18px 18px max(18px,env(safe-area-inset-bottom));display:grid;gap:18px;align-content:start}
.hoja header{display:flex;justify-content:space-between;align-items:center}.hoja .redondo{background:var(--tinte);color:var(--marca)}
.temas{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,max(5.2em,30%)),1fr));gap:10px}.tema{border:2px solid var(--linea);background:var(--carta);border-radius:16px;padding:0 0 8px;overflow:hidden;font-weight:600}.tema i{display:block;height:64px;background-size:auto 100%;background-repeat:no-repeat;background-position:right;margin-bottom:6px}.tema[aria-pressed=true]{border-color:var(--marca)}
.seg{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,6em),1fr));border:1px solid var(--linea);border-radius:14px;overflow:hidden;background:var(--carta)}.seg button{min-width:0;border:0;background:none;min-height:46px;padding:6px}.seg button[aria-pressed=true]{background:var(--marca);color:var(--sobre);font-weight:600}
.sw{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:4px 14px;align-items:center;cursor:pointer}.sw small{color:var(--suave);font-size:.88em;grid-column:1}.sw input{width:26px;height:26px;accent-color:var(--marca);grid-row:1/3;grid-column:2}
.recorte{display:grid;gap:12px;justify-items:center}.recorte canvas{width:240px;height:240px;border-radius:50%;touch-action:none;cursor:grab;background:var(--tinte)}.recorte input{width:240px;accent-color:var(--marca)}
.centro{min-height:100%;display:grid;grid-template-rows:auto 1fr;}
.centro .arte{background:var(--cab) var(--dibujo) right bottom/auto 100% no-repeat;color:#fff;padding:26px 22px 54px;min-height:190px;display:grid;align-content:end;gap:4px}.centro .arte h1{font-size:min(2em,9.5vw)}.centro .arte p{max-width:11em;font-size:min(1em,5.6vw)}
.centro .caja{width:min(100% - 28px,430px);margin:-32px auto 28px;display:grid;gap:16px;align-self:start}
.error{background:#fde2df;color:#7d1a13;border-radius:12px;padding:12px 14px}.error:empty{display:none}
.nota-l{color:var(--suave);font-size:.88em}
.volver{border:0;border-radius:99px;background:#0b3a78;color:#fff;padding:12px 18px;font:600 15px system-ui,sans-serif;box-shadow:0 3px 12px rgba(0,0,0,.3)}
.ancha .cuerpo{padding:22px 26px}.ancha .modulos{grid-template-columns:repeat(auto-fill,minmax(min(100%,11em),1fr))}.ancha .velo{align-items:center}.ancha .hoja{border-radius:var(--radio)}
@media (max-width:430px){.saludo{background-position:right -4em center}.centro .arte{background-position:right -4.5em bottom}}
.btn,.nav button,.item,.dias button,.seg button,.tema,.redondo{transition:transform .16s var(--sale),background-color .18s,color .18s,border-color .18s,filter .18s}
.btn:active,.tema:active,.dias button:active,.redondo:active{transform:scale(.96)}.nav button .ico{transition:transform .22s var(--sale)}.nav button:active .ico{transform:scale(.86)}
.app{--sale:cubic-bezier(.2,.8,.2,1)}
@keyframes sube{from{opacity:0;transform:translateY(14px)}}@keyframes aparece{from{opacity:0}}@keyframes crece{from{opacity:0;transform:scale(.8)}}@keyframes hoja{from{transform:translateY(100%)}}@keyframes arte{from{background-position-x:right -12em}}
.entra .cuerpo>*,.entra .modulos>*,.entra .fila,.entra .clase,.entra .saludo>div,.entra .centro .caja{animation:sube .42s var(--sale) backwards}
.entra .saludo,.entra .centro .arte{animation:arte .7s var(--sale) backwards}.entra .saludo .foto{animation:crece .45s var(--sale) backwards}
.entra .cuerpo>:nth-child(2),.entra .modulos>:nth-child(2),.entra .fila:nth-child(2),.entra .clase:nth-child(2){animation-delay:.04s}
.entra .cuerpo>:nth-child(3),.entra .modulos>:nth-child(3),.entra .fila:nth-child(3),.entra .clase:nth-child(3){animation-delay:.08s}
.entra .cuerpo>:nth-child(4),.entra .modulos>:nth-child(4),.entra .fila:nth-child(4),.entra .clase:nth-child(4){animation-delay:.12s}
.entra .cuerpo>:nth-child(n+5),.entra .modulos>:nth-child(n+5),.entra .fila:nth-child(n+5),.entra .clase:nth-child(n+5){animation-delay:.16s}
.abre .velo{animation:aparece .2s ease-out}.abre .hoja{animation:hoja .36s var(--sale)}.ancha.abre .hoja{animation-name:sube}
.velo.sale{opacity:0;transition:opacity .18s ease-in;animation:va .18s ease-in}@keyframes va{from{opacity:1}}.velo.sale .hoja{animation:baja .18s ease-in forwards}@keyframes baja{to{transform:translateY(40px)}}
.cambia .saludo,.cambia .cab,.cambia .modulos,.cambia .carta{animation:aparece .35s ease-out}
@media (prefers-reduced-motion:reduce){*{transition:none!important;animation:none!important}}
`;
// La clave y el usuario son los campos reales de la U (así el gestor de claves del navegador los reconoce).
UAX.CSS_LOGIN = `
uax-app form.val-login{display:grid!important;gap:14px!important;margin:0!important;font-family:inherit!important}
uax-app form.val-login .form-group{margin:0!important;width:100%!important}
uax-app form.val-login .input-group{display:block!important;width:100%!important}
uax-app form.val-login .input-group-addon,uax-app form.val-login #recoverypass,uax-app form.val-login .help-block{display:none!important}
uax-app form.val-login label.control-label{display:block!important;margin:0 0 6px!important;font:600 calc(var(--letra)*.94)/1.4 var(--fuente)!important;color:var(--texto)!important}
uax-app form.val-login input.form-control{display:block!important;float:none!important;width:100%!important;height:auto!important;min-height:52px!important;padding:10px 14px!important;font:400 calc(var(--letra)*1.06) var(--fuente)!important;color:var(--texto)!important;background:var(--carta)!important;border:1px solid var(--suave)!important;border-radius:calc(var(--radio)*.6)!important;box-shadow:none!important;box-sizing:border-box!important}
uax-app form.val-login input.form-control:focus{outline:3px solid var(--acento)!important;outline-offset:1px!important}
uax-app form.val-login #login-submit{display:block!important;width:100%!important;min-height:52px!important;border:0!important;border-radius:calc(var(--radio)*.8)!important;background:var(--marca)!important;color:var(--sobre)!important;font:700 calc(var(--letra)*1.06) var(--fuente)!important;text-shadow:none!important}
uax-app form.val-login .glyphicon{display:none!important}
uax-app form.val-login .error-login,uax-app #error-in{color:#b3261e!important;font:500 calc(var(--letra)*.88)/1.4 var(--fuente)!important;display:block!important;margin-top:6px!important}
uax-app #error-in:empty{display:none!important}
`;
