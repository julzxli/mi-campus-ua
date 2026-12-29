UAX.CSS = `
*,*::before,*::after{box-sizing:border-box}
.app{position:absolute;inset:0;font:400 var(--letra)/1.5 var(--fuente);color:var(--texto);background:var(--fondo);overflow:auto;-webkit-text-size-adjust:100%;scrollbar-color:var(--linea) transparent}
.app.hueco{background:none;overflow:visible;pointer-events:none}.app.hueco>*{pointer-events:auto}
h1,h2,h3,p{margin:0;text-wrap:balance}h1{font-size:1.5em;line-height:1.2}h2{font-size:1.15em;line-height:1.3}h3{font-size:1em}
button,input,select,textarea{font:inherit;color:inherit}button{cursor:pointer;-webkit-tap-highlight-color:transparent}
:focus-visible{outline:3px solid var(--acento);outline-offset:2px}
.ico{width:1.5em;height:1.5em;flex:none;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.redondo{width:44px;height:44px;border-radius:50%;border:0;background:rgba(255,255,255,.18);color:inherit;display:grid;place-items:center;padding:0;flex:none}

.cab{background:var(--cab);position:relative;z-index:2;color:#fff;padding:max(10px,env(safe-area-inset-top)) 16px 10px;display:flex;align-items:center;gap:12px}
.cab .t{flex:1;min-width:0}.cab .t b{display:block;font-size:1.1em;line-height:1.25;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}

.saludo{background:linear-gradient(var(--cab),var(--cab2));color:#fff;padding:20px 20px 24px;min-height:184px;display:flex;gap:16px;align-items:flex-end;border-radius:0 0 var(--radio) var(--radio)}
.saludo>div{min-width:0}.saludo h1{max-width:12em;overflow-wrap:anywhere}.saludo p{max-width:11em}
.foto{width:44px;height:44px;border-radius:50%;object-fit:cover;background:var(--tinte);color:var(--marca);display:grid;place-items:center;font-weight:700;line-height:1;border:2px solid #fff;flex:none;padding:0;overflow:hidden}
.foto img{width:100%;height:100%;object-fit:cover;display:block}.foto.gr{width:76px;height:76px;font-size:1.7em}
.cuerpo{padding:20px 16px 28px;max-width:1080px;margin:0 auto;display:grid;gap:14px;grid-template-columns:minmax(0,1fr)}
.carta{background:var(--carta);border:1px solid var(--linea);border-radius:var(--radio);padding:16px;min-width:0}
.sec>h2{font-size:1.05em}.sec{display:grid;gap:10px;grid-template-columns:minmax(0,1fr)}.sec>h2{padding:0 2px}
.modulos{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,8.5em),1fr));gap:10px}
.mod{display:flex;flex-direction:column;align-items:flex-start;gap:10px;text-align:left;background:var(--carta);border:1px solid var(--linea);border-radius:var(--radio);padding:14px;min-height:6.5em;min-width:0;overflow-wrap:anywhere;font-weight:600;line-height:1.25;transition:transform .16s var(--sale),border-color .16s ease}

.mod .ico{background:var(--tinte);color:var(--marca);width:2.6em;height:2.6em;padding:.55em;border-radius:calc(var(--radio)*.7)}
.mod.gr{background:var(--marca);color:var(--sobre);border-color:var(--marca);min-height:7em;font-size:1.1em}
.nav{display:flex;background:var(--carta);border-top:1px solid var(--linea);padding:4px 4px max(4px,env(safe-area-inset-bottom))}
.nav button{flex:1;min-width:0;border:0;background:none;color:var(--suave);display:grid;justify-items:center;gap:1px;padding:6px 2px;font-size:min(.78em,3.5vw);min-height:54px;border-radius:12px;position:relative;z-index:1}.pil{display:none;position:absolute;inset:0;border-radius:12px;background:var(--tinte);z-index:-1}
.nav button[aria-current]{color:var(--marca);font-weight:700;z-index:0}.nav button[aria-current] .pil{display:block}
.lado{background:var(--carta);border-right:1px solid var(--linea);overflow:auto;padding:12px}
.item{display:flex;width:100%;gap:12px;align-items:center;text-align:left;border:0;background:none;padding:10px 12px;border-radius:12px;min-height:46px}
.item[aria-current]{background:var(--tinte);color:var(--marca);font-weight:700}.item .ico{color:var(--marca)}.item.hijo{padding-left:34px}
.fijo{position:absolute}.arriba{top:0;left:0;right:0}.abajo{bottom:0;left:0;right:0}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:46px;padding:10px 18px;border-radius:calc(var(--radio)*.8);border:1px solid var(--linea);background:var(--carta);color:var(--marca);font-weight:600;text-align:center;line-height:1.25;white-space:pre-line}
.btn.p{background:var(--marca);color:var(--sobre);border-color:var(--marca)}.btn.x{color:var(--mal)}.btn.ancho{width:100%}
.btn:disabled{opacity:.5;cursor:default}
.enl{border:0;background:none;color:var(--marca);text-decoration:underline;text-underline-offset:3px;padding:8px 2px;min-height:40px;text-align:left}
.campo{display:grid;gap:6px;min-width:0}.rot{color:var(--suave);font-size:.88em}
.ent{width:100%;min-height:48px;padding:10px 12px;border:1px solid var(--suave);border-radius:calc(var(--radio)*.6);background:var(--carta);color:var(--texto);font-size:max(16px,1em);min-width:0}
textarea.ent{min-height:110px}.marca{width:24px;height:24px;accent-color:var(--marca);margin:10px;flex:none}
.ps{display:flex;flex-wrap:wrap;gap:8px;align-items:center;min-width:0}.ps>.tx{white-space:pre-line;overflow-wrap:anywhere;min-width:0}.ps>.ent{flex:1 1 170px}.fila .ps>.ent{flex-basis:100%}
.ps img.ic{width:24px;height:24px;object-fit:contain}.ps img.ft{max-width:140px;border-radius:10px}
.bien{color:var(--ok);font-weight:700}
.kv{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,8.6em),1fr));gap:14px 18px}
.kv>div{display:grid;gap:3px;align-content:start;min-width:0}.kv b{font-weight:600;overflow-wrap:anywhere}
.filas{display:grid;gap:10px;grid-template-columns:repeat(auto-fit,minmax(min(100%,18em),1fr))}
.fila{border:1px solid var(--linea);border-radius:var(--radio);padding:16px;display:grid;gap:12px;grid-template-columns:minmax(0,1fr);background:var(--carta);align-content:start}
.fila .cabz{font-weight:700;font-size:1.05em}.par{display:flex;flex-wrap:wrap;justify-content:space-between;gap:14px;align-items:baseline}.par>:last-child{justify-content:flex-end;text-align:right}
.par.ctl{display:grid;gap:4px}.par.ctl>:last-child{justify-content:flex-start;text-align:left}
.tabla{overflow:auto}.tabla table{border-collapse:collapse;width:100%}.tabla th{color:var(--suave);font-weight:600;font-size:.88em;text-align:left;border-bottom:2px solid var(--linea);padding:10px;vertical-align:bottom}
.tabla td{padding:10px;border-bottom:1px solid var(--linea);vertical-align:middle}.tabla tr.g td{background:var(--tinte);font-weight:600}
.nota{font-weight:700;font-variant-numeric:tabular-nums}.nota.baja,.cortes .baja,.def.baja b{color:var(--mal)}
.enc{display:flex;gap:12px;align-items:flex-start}.enc .marca{margin:0}.cabt{flex:1;min-width:0;display:grid;gap:3px;overflow-wrap:anywhere}.fila .cabz{line-height:1.3}
.def{text-align:right;line-height:1.1;flex:none}.def b{display:block;font-size:1.75em;font-variant-numeric:tabular-nums;letter-spacing:-.02em}.def span{color:var(--suave);font-size:.82em}
.cortes{display:grid;grid-template-columns:repeat(auto-fit,minmax(4.8em,1fr));border-top:1px solid var(--linea);padding-top:12px;gap:10px}.cortes div{display:grid;gap:1px}.cortes span{color:var(--suave);font-size:.82em}.cortes b{font-variant-numeric:tabular-nums}
.est{flex:none;padding:3px 10px;border-radius:99px;font-size:.88em;font-weight:600;background:var(--tinte);color:var(--marca)}.est.ok{background:var(--okf);color:var(--ok)}.est.av{background:var(--avf);color:var(--av)}
.monto b{display:block;font-size:1.6em;line-height:1.2;font-variant-numeric:tabular-nums;letter-spacing:-.02em;overflow-wrap:anywhere}
.lista{background:var(--carta);border:1px solid var(--linea);border-radius:var(--radio);overflow:hidden}.ren{display:flex;width:100%;align-items:center;gap:14px;min-height:54px;padding:10px 14px;border:0;background:none;text-align:left;font-weight:500;line-height:1.3;transition:background-color .16s ease}.ren+.ren{border-top:1px solid var(--linea)}.ren>span:not(.ch),.puerta>span:not(.ch){flex:1;min-width:0;overflow-wrap:anywhere}.ren>.ico{color:var(--marca)}
.ch{flex:none;color:var(--suave);display:grid;transform:scaleX(-1)}.ch .ico{width:1.1em;height:1.1em}
.modulos>.lista{grid-column:1/-1}.puertas{display:grid;gap:10px}.puerta{display:flex;align-items:center;gap:14px;width:100%;min-height:76px;padding:16px;border:1px solid var(--linea);border-radius:var(--radio);background:var(--carta);text-align:left;font-weight:600;font-size:1.08em;line-height:1.3;transition:transform .16s var(--sale),filter .16s ease}.puerta>.ico{color:var(--marca)}.puerta:first-child{background:var(--marca);border-color:var(--marca);color:var(--sobre);min-height:92px}.puerta:first-child>.ico,.puerta:first-child .ch{color:inherit}
.btn.q{border-color:transparent;background:none;text-decoration:none}.aparte{width:min(100% - 28px,430px);margin:-14px auto 28px;display:flex;flex-wrap:wrap;justify-content:center;gap:4px}
::selection{background:var(--marca);color:var(--sobre)}.ent{caret-color:var(--marca)}
.dias{display:grid;grid-template-columns:repeat(auto-fit,minmax(2.25em,1fr));gap:6px;padding:2px}.dias button{min-width:0;min-height:44px;border:1px solid var(--linea);background:var(--carta);border-radius:12px;padding:6px 0;font-weight:600;font-size:.94em}
.dias button[aria-pressed=true]{background:var(--marca);color:var(--sobre);border-color:var(--marca)}.dias button[data-n="0"]{color:var(--suave);font-weight:400}.dias button[data-n="0"][aria-pressed=true]{color:var(--sobre)}
.dias button[data-hoy]{box-shadow:inset 0 0 0 1.5px var(--marca)}
.agenda{display:grid;gap:8px;margin-top:6px;grid-template-columns:minmax(0,1fr)}.clase{display:flex;gap:12px}.clase time{flex:0 0 3.1em;display:grid;align-content:space-between;padding:10px 0;font-variant-numeric:tabular-nums;line-height:1.2}.clase time span{color:var(--suave);font-size:.88em}
.cl{flex:1;min-width:0;background:var(--tinte);border-radius:calc(var(--radio)*.7);padding:10px 14px 12px;min-height:5em;display:grid;gap:6px;align-content:start;overflow-wrap:anywhere}.cl>b{line-height:1.3}
.libre{color:var(--suave);font-size:.88em;padding:2px 0 2px calc(3.52em + 12px)}
.det{display:flex;flex-wrap:wrap;gap:2px 14px;color:var(--suave);font-size:.88em;line-height:1.4}.cl .det{color:color-mix(in srgb,var(--texto) 78%,var(--tinte))}
.semana{display:grid;grid-template-columns:repeat(var(--n),minmax(0,1fr));gap:10px}.semana .dia{display:grid;gap:8px;align-content:start}.semana .bl{background:var(--tinte);border-radius:12px;padding:10px;font-size:.9em;display:grid;gap:3px;overflow-wrap:anywhere}.semana time{display:flex;gap:.5em;color:var(--marca);font-variant-numeric:tabular-nums}
.velo{position:absolute;inset:0;background:rgba(10,14,25,.55);display:grid;align-items:end;justify-items:center;z-index:5}
.hoja{background:var(--fondo);color:var(--texto);width:100%;max-width:560px;max-height:92%;overflow:auto;border-radius:var(--radio) var(--radio) 0 0;padding:18px 18px max(18px,env(safe-area-inset-bottom));display:grid;gap:18px;align-content:start}
.hoja header{position:relative;padding-top:8px;margin-top:-8px;touch-action:none;display:flex;justify-content:space-between;align-items:center}.hoja .redondo{background:var(--tinte);color:var(--marca)}
.temas{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,max(5.2em,30%)),1fr));gap:10px}.tema{border:2px solid var(--linea);background:var(--carta);border-radius:16px;padding:0 0 8px;overflow:hidden;font-weight:600}.tema i{height:76px;margin-bottom:6px;overflow:hidden}.mini{position:relative;flex:none;width:195%;aspect-ratio:390/190;left:-95%}.tema i{display:flex;align-items:flex-end}.mini *{animation:none!important}.tema[aria-pressed=true]{border-color:var(--marca)}
.app:not(.ancha) .hoja header::before{content:'';position:absolute;top:-2px;left:50%;width:38px;height:4px;margin-left:-19px;border-radius:9px;background:var(--linea)}
.letras .tema{padding:10px 6px;line-height:1.25;overflow-wrap:anywhere;display:grid;justify-items:center;align-content:space-between;gap:4px}.ag{font-size:1.8em;line-height:1.3;color:var(--marca)}
.esq{display:grid;gap:12px}.esq i{display:block;height:76px;border-radius:var(--radio);background:var(--tinte);animation:late 1.1s ease-in-out infinite alternate}.esq i:nth-child(2){animation-delay:.16s}.esq i:nth-child(3){animation-delay:.32s;height:120px}@keyframes late{to{opacity:.45}}
.avance{display:none;position:absolute;left:0;right:0;bottom:0;height:3px;overflow:hidden;z-index:3}.carga .avance{display:block}.avance::before{content:'';position:absolute;inset:0;width:40%;border-radius:9px;background:var(--acento);animation:corre 1s ease-in-out infinite}@keyframes corre{from{transform:translateX(-110%)}to{transform:translateX(260%)}}
.seg{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,6em),1fr));border:1px solid var(--linea);border-radius:14px;overflow:hidden;background:var(--carta)}.seg button{min-width:0;border:0;background:none;min-height:46px;padding:6px}.seg button[aria-pressed=true]{background:var(--marca);color:var(--sobre);font-weight:600}
.sw{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:4px 14px;align-items:center;cursor:pointer}.sw small{color:var(--suave);font-size:.88em;grid-column:1}.sw input{width:26px;height:26px;accent-color:var(--marca);grid-row:1/3;grid-column:2}
.recorte{display:grid;gap:12px;justify-items:center}.recorte canvas{width:240px;height:240px;border-radius:50%;touch-action:none;cursor:grab;background:var(--tinte)}.recorte input{width:240px;accent-color:var(--marca)}
.centro{min-height:100%;display:grid;align-content:start}
.centro .arte{background:linear-gradient(var(--cab),var(--cab2));color:#fff;padding:26px 22px 54px;min-height:236px;display:grid;align-content:end;gap:4px}.centro .arte h1{font-size:min(2em,9.5vw)}.centro .arte p{max-width:11em;font-size:min(1em,5.6vw)}
.centro .caja{width:min(100% - 28px,430px);margin:-32px auto 28px;display:grid;gap:16px;align-self:start}
.error{background:#fde2df;color:#7d1a13;border-radius:12px;padding:12px 14px}.error:empty{display:none}
.seg.cuatro{grid-template-columns:repeat(auto-fit,minmax(max(4.2em,25% - 1px),1fr))}.ren.aviso>span small{display:block;color:var(--suave);font-size:.88em;font-weight:400}.ren.aviso .redondo{background:none;color:var(--suave)}.ren.pasado>span{opacity:.6}.falta{display:flex;align-items:center;gap:12px;padding:10px 0;border-top:1px solid var(--linea)}.falta>span:first-child{flex:1;min-width:0;overflow-wrap:anywhere;font-weight:600;line-height:1.3}.falta>b{font-size:1.3em;font-variant-numeric:tabular-nums}.falta:first-of-type{border:0}
.nota-l{color:var(--suave);font-size:.88em}
.volver{border:0;border-radius:99px;background:#0b3a78;color:#fff;padding:12px 18px;font:600 15px system-ui,sans-serif;box-shadow:0 3px 12px rgba(0,0,0,.3)}
.ancha .cuerpo{padding:22px 26px}.ancha .lista{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,17em),1fr));}.ancha .ren{border:0!important;outline:.5px solid var(--linea)}.ancha .puertas{grid-template-columns:repeat(auto-fit,minmax(min(100%,17em),1fr))}.ancha .modulos{grid-template-columns:repeat(auto-fill,minmax(min(100%,11em),1fr))}.ancha .velo{align-items:center}.ancha .hoja{border-radius:var(--radio)}
@media (max-width:430px){.saludo>div:not(.escena){max-width:12.5em}.arte h1{max-width:8em}.saludo p{max-width:8.6em}}
.btn,.nav button,.item,.dias button,.seg button,.tema,.redondo{transition:transform .16s var(--sale),background-color .18s,color .18s,border-color .18s,filter .18s}
.btn:active,.mod:active,.tema:active,.dias button:active,.redondo:active,.puerta:active{transform:scale(.97)}.ren:active,.item:active{background:var(--tinte)}
@media (hover:hover) and (pointer:fine){.mod:hover{border-color:var(--marca)}.redondo:hover{background:rgba(255,255,255,.3)}.item:hover,.ren:hover,.btn:hover{background:var(--tinte)}.btn.p:hover{background:var(--marca);filter:brightness(1.12)}.puerta:hover{filter:brightness(1.08)}}.nav button .ico{transition:transform .22s var(--sale)}.nav button:active .ico{transform:scale(.86)}
.app{--sale:cubic-bezier(.23,1,.32,1);--cajon:cubic-bezier(.32,.72,0,1)}
@keyframes sube{from{opacity:0;transform:translateY(10px)}}@keyframes aparece{from{opacity:0}}@keyframes hoja{from{transform:translateY(100%)}}@keyframes arte{from{opacity:0;transform:translateX(36px)}}@keyframes va{to{opacity:0}}@keyframes baja{to{transform:translateY(100%)}}@keyframes lado{from{opacity:0;transform:translateX(calc(var(--s,1)*28px))}}@keyframes brota{from{opacity:0;transform:scale(.7)}}@keyframes elige{40%{transform:scale(1.05)}}
.centro .caja{position:relative;z-index:1}.con-escena{position:relative;overflow:hidden;isolation:isolate;cursor:pointer;-webkit-tap-highlight-color:transparent}.con-escena>:not(.escena):not(.chispa){position:relative;z-index:1}
.escena{position:absolute;right:0;bottom:0;height:min(100%,250px);width:auto;aspect-ratio:390/190;z-index:0;pointer-events:none;contain:layout style}
@media (min-width:560px){.escena{-webkit-mask:linear-gradient(90deg,transparent,#000 24%);mask:linear-gradient(90deg,transparent,#000 24%)}}
.pz{position:absolute;overflow:visible}.todo{inset:0}.escena [data-capa]{transition:transform .3s ease-out}
.chispa{position:absolute;width:20px;height:20px;z-index:2;pointer-events:none}
@keyframes flota{50%{transform:translateY(-5px) rotate(-3deg)}}@keyframes vuelo{35%{transform:translate(70px,-46px) rotate(-14deg) scale(.8);opacity:1}36%{transform:translate(90px,-60px);opacity:0}37%{transform:translate(-300px,30px) rotate(8deg);opacity:0}45%{opacity:1}}@keyframes barrido{40%{transform:translateX(-22px)}}
.avion{animation:flota 5s ease-in-out infinite}.toca .avion{animation:vuelo 1.7s cubic-bezier(.45,0,.2,1)}.toca .franja{animation:barrido .8s var(--sale)}.toca .f2{animation-delay:.05s}.toca .f3{animation-delay:.1s}
@keyframes mece{50%{transform:rotate(3.5deg)}}@keyframes sacude{20%{transform:rotate(-5deg)}45%{transform:rotate(4deg)}70%{transform:rotate(-2deg)}}@keyframes cae{8%{opacity:1}85%{opacity:1}100%{transform:translate(-70px,225px) rotate(320deg);opacity:0}}@keyframes giro{to{transform:rotate(72deg)}}
.escena .rama{animation:mece 7s ease-in-out infinite}.toca .rama{animation:sacude .9s var(--sale)}.toca .gira{animation:giro .9s var(--sale)}.cae{opacity:0;animation:cae 8s linear infinite}
@keyframes respira{50%{transform:translateY(2.5px)}}@keyframes pestanea{0%,94%,100%{transform:scaleY(1)}97%{transform:scaleY(.1)}}@keyframes oreja{30%{transform:rotate(-14deg)}65%{transform:rotate(9deg)}}@keyframes saluda{20%,60%{transform:translateY(-26px) rotate(-16deg)}40%,80%{transform:translateY(-26px) rotate(14deg)}}@keyframes brinca{35%{transform:translateY(-10px)}}
.oso{animation:respira 4s ease-in-out infinite}.ojos{animation:pestanea 4.6s linear infinite}.escena .oreja{transform-origin:70% 90%}.escena .o2{transform-origin:30% 90%}.escena .pata{transform-origin:60% 100%;transition:transform .3s}.toca .oreja{animation:oreja .5s ease-in-out 2}.toca .pata{animation:saluda 1.3s ease-in-out}.toca .oso{animation:brinca .5s var(--sale)}
@keyframes titila{50%{opacity:.25}}@keyframes fugaz{0%{transform:translate(-40px,-18px);opacity:0}20%{opacity:1}100%{transform:translate(190px,74px);opacity:0}}@keyframes luna{40%{transform:rotate(-16deg) scale(1.07)}}
.titila{animation:titila 3.6s ease-in-out infinite}.fugaz{opacity:0;animation:fugaz 1s ease-out 2.5s}.toca .fugaz{animation:fugaz .9s ease-out}.toca .luna{animation:luna .9s var(--sale)}
@keyframes ola{to{transform:translateX(-14.2857%)}}@keyframes barco{25%{transform:translateY(-3px) rotate(-3deg)}75%{transform:translateY(2px) rotate(3deg)}}@keyframes salto{30%{transform:translateY(-22px) rotate(-12deg)}65%{transform:translateY(3px) rotate(7deg)}}@keyframes rayos{to{transform:rotate(360deg)}}@keyframes ave{50%{transform:translate(12px,-6px)}}
.ola{animation:ola 9s linear infinite}.l2{animation-duration:6.5s;animation-direction:reverse}.l3{animation-duration:5s}.escena .barco{transform-origin:50% 100%;animation:barco 4.5s ease-in-out infinite}.toca .barco{animation:salto .9s var(--sale)}.rayos{animation:rayos 40s linear infinite}.toca .rayos{animation:rayos 1.2s var(--sale)}.ave{animation:ave 6s ease-in-out infinite}.a2{animation-delay:-2.5s}
@keyframes tallo{50%{transform:rotate(5deg)}}@keyframes vuela{25%{transform:translate(20px,-12px) rotate(10deg)}50%{transform:translate(38px,8px)}75%{transform:translate(12px,14px) rotate(-10deg)}}@keyframes paseo{25%{transform:translate(70px,-26px) rotate(22deg)}50%{transform:translate(128px,12px)}75%{transform:translate(20px,34px) rotate(-22deg)}}@keyframes ala{to{transform:scaleX(.35)}}
.escena .mece{transform-origin:50% 100%;animation:tallo 5s ease-in-out infinite}.toca .mece{animation:sacude 1s var(--sale)}.vuela{animation:vuela 9s ease-in-out infinite}.toca .vuela{animation:paseo 1.8s ease-in-out}.escena .ala{transform-origin:100% 50%;animation:ala .28s ease-in-out infinite alternate}.escena .der{transform-origin:0 50%}
/* Al llegar al inicio: una sola entrada escalonada. Entre pestañas: un paso corto. */
.entra .cuerpo>*,.entra .caja{animation:sube .38s var(--sale) backwards}.entra .escena{animation:arte .7s var(--sale) backwards}
.entra .cuerpo>:nth-child(2){animation-delay:.05s}.entra .cuerpo>:nth-child(3){animation-delay:.09s}.entra .cuerpo>:nth-child(n+4){animation-delay:.12s}
.entra .mod .ico{animation:brota .4s var(--sale) backwards}.entra .mod:nth-child(1) .ico{animation-delay:.08s}.entra .mod:nth-child(2) .ico{animation-delay:.12s}.entra .mod:nth-child(3) .ico{animation-delay:.16s}.entra .mod:nth-child(n+4) .ico{animation-delay:.2s}
.pasa .cuerpo,.gira-dia{animation:lado .26s var(--sale)}
.abre .velo{animation:aparece .2s ease}.abre .hoja{animation:hoja .4s var(--cajon)}.ancha.abre .hoja{animation:sube .22s var(--sale)}
.velo.sale{animation:va .24s ease forwards}.velo.sale .hoja{animation:baja .24s var(--cajon) forwards}.ancha .velo.sale .hoja{animation:none}
.cambia{animation:aparece .3s ease}.cambia .tema[aria-pressed=true]{animation:elige .34s var(--sale)}
@media (prefers-reduced-motion:reduce){*,.app *{transition-property:opacity,color,background-color!important}.entra .cuerpo>*,.entra .caja,.pasa .cuerpo,.abre .hoja,.ancha.abre .hoja{animation:aparece .2s ease!important}.gira-dia{animation:aparece .2s ease!important}.entra .escena,.escena *,.velo.sale .hoja,.entra .mod .ico,.esq i,.cambia .tema{animation:none!important}.avance::before{width:100%;animation:late 1s ease infinite alternate!important}}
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
