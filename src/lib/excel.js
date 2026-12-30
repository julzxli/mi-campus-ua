// EXCEL: arma el .xlsx de las notas sin librerías. Un .xlsx es un ZIP con archivos XML; aquí va sin comprimir.
(() => {
  const esc = (t) => String(t).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const letra = (n) => (n > 26 ? letra(Math.floor((n - 1) / 26)) : '') + String.fromCharCode(65 + (n - 1) % 26);
  const TABLA = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
  const crc = (b) => { let c = ~0; for (const x of b) c = TABLA[(c ^ x) & 255] ^ (c >>> 8); return ~c >>> 0; };
  function zip(archivos) {
    const partes = [], indice = []; let pos = 0, tam = 0;
    for (const [nombre, texto] of archivos) {
      const n = new TextEncoder().encode(nombre), d = new TextEncoder().encode(texto), v = new DataView(new ArrayBuffer(30)), c = new DataView(new ArrayBuffer(46)), suma = crc(d);
      const comun = (x, o) => { x.setUint16(o, 20, true); x.setUint16(o + 2, 0x800, true); x.setUint16(o + 8, 0x21, true); x.setUint32(o + 10, suma, true); x.setUint32(o + 14, d.length, true); x.setUint32(o + 18, d.length, true); x.setUint16(o + 22, n.length, true); };
      v.setUint32(0, 0x04034b50, true); comun(v, 4);
      c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); comun(c, 6); c.setUint32(42, pos, true);
      partes.push(new Uint8Array(v.buffer), n, d); indice.push(new Uint8Array(c.buffer), n);
      pos += 30 + n.length + d.length; tam += 46 + n.length;
    }
    const f = new DataView(new ArrayBuffer(22));
    f.setUint32(0, 0x06054b50, true); f.setUint16(8, archivos.length, true); f.setUint16(10, archivos.length, true); f.setUint32(12, tam, true); f.setUint32(16, pos, true);
    const todo = [...partes, ...indice, new Uint8Array(f.buffer)], out = new Uint8Array(pos + tam + 22);
    let i = 0; for (const p of todo) { out.set(p, i); i += p.length; }
    return out;
  }

  // Mezcla un color del tema con blanco: en Excel el fondo siempre es claro, también con el tema Noche.
  const claro = (hex, k) => 'FF' + [1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * k + 255 * (1 - k)).toString(16).padStart(2, '0')).join('').toUpperCase();
  const ESTADOS = [['Aprobada', 0], ['Ya la pasaste', 0], ['Vas bien', 0], ['Necesitas subir', 1], ['Podrías habilitar', 1], ['Revisar', 1], ['Faltan pesos', 1], ['Ya no alcanza', 2], ['No alcanzó', 2]];
  const TINTAS = [['FF17653A', 'FFDFF3E5'], ['FF7A4A00', 'FFFDECCB'], ['FFA92A1F', 'FFFDE2DF']];

  function estilos(t) {
    const cab = claro(t.cab, 1), tinte = claro(t.cab, .1), linea = claro(t.cab, .22), suave = 'FF5B6575', texto = 'FF1C2430', acento = claro(t.acento, 1), cebra = claro(t.cab, .04);
    const fuente = (s, c, b) => `<font>${b ? '<b/>' : ''}<sz val="${s}"/><color rgb="${c}"/><name val="Calibri"/><family val="2"/></font>`;
    const fuentes = [fuente(11, texto), fuente(20, 'FFFFFFFF', 1), fuente(11, 'FFFFFFFF'), fuente(10, suave), fuente(18, cab, 1), fuente(11, 'FFFFFFFF', 1), fuente(11, texto, 1), fuente(12, cab, 1)];
    const rellenos = ['<fill><patternFill patternType="none"/></fill>', '<fill><patternFill patternType="gray125"/></fill>', ...[cab, tinte, cebra, claro(t.acento, .16)].map((c) => `<fill><patternFill patternType="solid"><fgColor rgb="${c}"/><bgColor indexed="64"/></patternFill></fill>`)];
    const lado = (n, c, e = 'thin') => `<${n} style="${e}"><color rgb="${c}"/></${n}>`;
    const bordes = ['<border><left/><right/><top/><bottom/><diagonal/></border>', `<border><left/><right/><top/>${lado('bottom', linea)}<diagonal/></border>`, `<border>${lado('left', acento)}${lado('right', acento)}${lado('top', acento)}${lado('bottom', acento)}<diagonal/></border>`, `<border><left/><right/><top/>${lado('bottom', acento, 'medium')}<diagonal/></border>`];
    const xf = ([f, r, b, n, h, wrap, ind]) => `<xf numFmtId="${n}" fontId="${f}" fillId="${r}" borderId="${b}" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="${h}" vertical="center"${wrap ? ' wrapText="1"' : ''}${ind ? ` indent="${ind}"` : ''}/></xf>`;
    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="2"><numFmt numFmtId="164" formatCode="0.0"/><numFmt numFmtId="165" formatCode="0.00"/></numFmts><fonts count="${fuentes.length}">${fuentes.join('')}</fonts><fills count="${rellenos.length}">${rellenos.join('')}</fills><borders count="${bordes.length}">${bordes.join('')}</borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="${XF.length}">${XF.map(xf).join('')}</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles><dxfs count="3">${TINTAS.map(([c, f]) => `<dxf><font><b/><color rgb="${c}"/></font><fill><patternFill patternType="solid"><fgColor rgb="${f}"/><bgColor rgb="${f}"/></patternFill></fill></dxf>`).join('')}</dxfs></styleSheet>`;
  }
  // [fuente, relleno, borde, formato, alineación, ajustar, sangría]
  const NOM = ['normal', 'titulo', 'sub', 'rotulo', 'dato', 'datoNota', 'cab', 'cabIzq', 'mat', 'txt', 'ent', 'n1', 'n2', 'falta', 'estado', 'mat2', 'txt2', 'ent2', 'n12', 'n22', 'falta2', 'estado2', 'ayuda', 'editaPor', 'editaNota', 'seccion', 'suma'];
  const XF = [[0, 0, 0, 0, 'general'], [1, 2, 0, 0, 'left', 0, 1], [2, 2, 0, 0, 'left', 0, 1], [3, 3, 0, 0, 'left', 0, 1], [4, 3, 3, 1, 'left', 0, 1], [4, 3, 3, 165, 'left', 0, 1], [5, 2, 0, 0, 'center', 1], [5, 2, 0, 0, 'left', 1, 1],
    [6, 0, 1, 0, 'left', 1, 1], [0, 0, 1, 0, 'center'], [0, 0, 1, 1, 'center'], [0, 0, 1, 164, 'center'], [0, 0, 1, 165, 'center'], [7, 0, 1, 164, 'center'], [6, 0, 1, 0, 'center'],
    [6, 4, 1, 0, 'left', 1, 1], [0, 4, 1, 0, 'center'], [0, 4, 1, 1, 'center'], [0, 4, 1, 164, 'center'], [0, 4, 1, 165, 'center'], [7, 4, 1, 164, 'center'], [6, 4, 1, 0, 'center'],
    [3, 0, 0, 0, 'left', 1, 1], [7, 5, 2, 9, 'center'], [7, 5, 2, 164, 'center'], [7, 0, 0, 0, 'left', 0, 1], [6, 0, 1, 9, 'center']];
  const S = Object.fromEntries(NOM.map((n, i) => [n, i]));

  // Una celda: número, texto o { f: fórmula, v: resultado }. El resultado va guardado para los visores que no calculan.
  const celda = (ref, v, s) => {
    if (v == null || v === '') return `<c r="${ref}" s="${s}"/>`;
    if (typeof v === 'number') return `<c r="${ref}" s="${s}"><v>${v}</v></c>`;
    if (v.f) return typeof v.v === 'number' ? `<c r="${ref}" s="${s}"><f>${esc(v.f)}</f><v>${v.v}</v></c>` : `<c r="${ref}" s="${s}" t="str"><f>${esc(v.f)}</f><v>${esc(v.v ?? '')}</v></c>`;
    return `<c r="${ref}" s="${s}" t="inlineStr"><is><t xml:space="preserve">${esc(v)}</t></is></c>`;
  };
  const fila = (n, alto, celdas) => `<row r="${n}"${alto ? ` ht="${alto}" customHeight="1"` : ''}>${celdas.map(([c, v, s]) => celda(letra(c) + n, v, S[s])).join('')}</row>`;
  const hoja = (vista, cols, filas, resto, pr = '') => `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetPr>${pr}<pageSetUpPr fitToPage="1"/></sheetPr><sheetViews><sheetView showGridLines="0" workbookViewId="0"${vista}</sheetView></sheetViews><sheetFormatPr defaultRowHeight="18"/><cols>${cols.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('')}</cols><sheetData>${filas.join('')}</sheetData>${resto}</worksheet>`;

  UAX.excelNotas = (d, tema, hoy = new Date()) => {
    const t = UAX.colores({ tema, luz: 'dia' }), k = d.cortes.length, F0 = 9, n = d.materias.length, F1 = F0 + n - 1;
    const C = { mat: 1, cod: 2, cre: 3, c0: 4, vas: 4 + k, acu: 5 + k, def: 6 + k, fal: 7 + k, est: 8 + k }, L = (x) => letra(C[x]), ult = C.est;
    const P = "'Pesos y meta'!", peso = (i) => `${P}$C$${6 + i}`, meta = `${P}$C$${8 + k}`, rango = (x) => `${L(x)}${F0}:${L(x)}${F1}`;
    const r = d.materias.map((m) => UAX.calcular(m, d.cortes));
    const conCreditos = d.materias.every((m) => m.creditos);
    const filas = [], uniones = [];
    const banda = (x, est) => Array.from({ length: ult }, (_, i) => [i + 1, i ? null : x, est]);
    filas.push(fila(1, 36, banda('Mis notas', 'titulo')), fila(2, 22, banda(`Leídas el ${String(hoy.getDate()).padStart(2, '0')}/${String(hoy.getMonth() + 1).padStart(2, '0')}/${hoy.getFullYear()}. Cálculo estimado con los pesos de la otra hoja.`, 'sub')));
    uniones.push(`A1:${L('est')}1`, `A2:${L('est')}2`);
    // Resumen: cuatro cifras arriba para no tener que buscarlas en la tabla.
    const cuenta = (xs) => ({ f: xs.map((x) => `COUNTIF(${rango('est')},"${x}")`).join('+'), v: r.filter((x) => xs.includes(x.estado)).length });
    const prom = UAX.promedio(d);
    const cifras = [['Materias', { f: `COUNTA(${rango('mat')})`, v: n }, 'dato'],
      [conCreditos ? 'Promedio ponderado hasta hoy' : 'Promedio hasta hoy', { f: conCreditos ? `IFERROR(SUMPRODUCT(${rango('vas')},${rango('cre')})/SUMIF(${rango('vas')},">=0",${rango('cre')}),"")` : `IFERROR(AVERAGE(${rango('vas')}),"")`, v: prom ?? '' }, 'datoNota'],
      ['Van bien o ya están', cuenta(['Aprobada', 'Ya la pasaste', 'Vas bien']), 'dato'], ['Para ponerle cuidado', cuenta(['Necesitas subir', 'Podrías habilitar', 'Revisar', 'Ya no alcanza', 'No alcanzó']), 'dato']];
    const cortesDe = [1, 2, Math.max(5, Math.ceil((ult + 4) / 2)), 0]; cortesDe[3] = Math.min(ult, cortesDe[2] + 3); // columnas donde empieza cada cifra
    const tira = (cual) => { const c = []; for (let x = 1; x <= ult; x++) { const j = cortesDe.indexOf(x), g = cortesDe.filter((y) => y <= x).length - 1; c.push([x, j < 0 ? null : cifras[j][cual], cual ? cifras[g][2] : 'rotulo']); } return c; };
    filas.push(fila(3, 8, []), fila(4, 20, tira(0)), fila(5, 32, tira(1)), fila(6, 8, []));
    cortesDe.forEach((x, i) => { const y = (cortesDe[i + 1] ?? ult + 1) - 1; if (y > x) uniones.push(`${letra(x)}4:${letra(y)}4`, `${letra(x)}5:${letra(y)}5`); });
    filas.push(fila(7, 20, [[1, '«Te falta» es la nota mínima que necesitas en lo que aún no tiene calificación.', 'ayuda'], ...Array.from({ length: ult - 1 }, (_, i) => [i + 2, null, 'ayuda'])])); uniones.push(`A7:${L('est')}7`);
    filas.push(fila(8, 34, [[1, 'Materia', 'cabIzq'], ...['Código', 'Créditos', ...d.cortes.map((c) => c.nombre), 'Vas en', 'Acumulado', 'Definitiva', 'Te falta', 'Estado'].map((x, i) => [i + 2, x, 'cab'])]));
    d.materias.forEach((m, i) => {
      const f = F0 + i, z = i % 2 ? '2' : '', q = r[i], N = `${L('c0')}${f}:${letra(C.c0 + k - 1)}${f}`, c = (x) => L(x) + f, uno = d.cortes.map((_, j) => letra(C.c0 + j) + f);
      const pesos = d.cortes.map((_, j) => peso(j)), sum = (g) => (k ? uno.map(g).join('+') : '0');
      const hecho = `(${sum((u, j) => `IF(ISNUMBER(${u}),${pesos[j]},0)`)})`, pend = `(${sum((u, j) => `IF(${u}="",${pesos[j]},0)`)})`;
      const hay = k ? `COUNT(${N})` : '0', raro = k ? `COUNTA(${N})>COUNT(${N})` : 'FALSE', listo = k ? `AND(COUNT(${pesos[0]}:${pesos[k - 1].split('!')[1]})=${k})` : 'TRUE';
      const cierre = `IF(${c('vas')}>=${meta},"Aprobada",IF(${c('vas')}>=2.5,"Podrías habilitar","No alcanzó"))`;
      filas.push(fila(f, 26, [[C.mat, m.materia, 'mat' + z], [C.cod, m.codigo, 'txt' + z], [C.cre, m.creditos, 'ent' + z], ...m.notas.map((x, j) => [C.c0 + j, x, 'n1' + z]),
        [C.vas, { f: `IF(${raro},"",IF(${hay}=0,IF(N(${c('def')})>0,${c('def')},""),IF(NOT(${listo}),IF(N(${c('def')})>0,${c('def')},""),IF(ROUND(${pend},6)=0,IF(ISNUMBER(${c('def')}),${c('def')},ROUND(${c('acu')},1)),ROUND(${c('acu')}/${hecho},4)))))`, v: q.vas ?? '' }, 'n2' + z],
        [C.acu, { f: `IF(OR(${raro},${hay}=0,NOT(${listo})),"",ROUND(${sum((u, j) => `N(${u})*${pesos[j]}`)},4))`, v: q.acumulado ?? '' }, 'n2' + z],
        [C.def, m.definitiva, 'n1' + z],
        [C.fal, { f: `IF(${c('acu')}="","",IF(ROUND(${pend},6)=0,"",ROUNDUP(ROUND(MAX(0,${meta}-${c('acu')})/${pend},4),1)))`, v: q.falta ?? '' }, 'falta' + z],
        [C.est, { f: `IF(${raro},"Revisar",IF(${hay}=0,IF(${c('vas')}="","Sin notas",${cierre}),IF(NOT(${listo}),IF(${c('vas')}="","Faltan pesos",${cierre}),IF(${c('fal')}="",${cierre},IF(${c('fal')}=0,"Ya la pasaste",IF(${c('fal')}<=3,"Vas bien",IF(${c('fal')}<=5,"Necesitas subir","Ya no alcanza")))))))`, v: q.estado }, 'estado' + z]]));
    });
    const reglas = ESTADOS.map(([x, g], i) => `<cfRule type="cellIs" dxfId="${g}" priority="${i + 1}" operator="equal"><formula>"${x}"</formula></cfRule>`).join('');
    const bajas = (ref, p) => `<conditionalFormatting sqref="${ref}"><cfRule type="expression" dxfId="2" priority="${p}"><formula>AND(ISNUMBER(${ref.split(':')[0]}),${ref.split(':')[0]}&lt;3)</formula></cfRule></conditionalFormatting>`;
    const pie = '<pageMargins left="0.4" right="0.4" top="0.5" bottom="0.5" header="0.3" footer="0.3"/><pageSetup paperSize="9" orientation="landscape" fitToWidth="1" fitToHeight="0"/>';
    const largo = Math.min(44, Math.max(28, ...d.materias.map((m) => m.materia.length * 1.15 + 3)));
    const notas = hoja(` tabSelected="1"><pane xSplit="1" ySplit="8" topLeftCell="B9" activePane="bottomRight" state="frozen"/><selection pane="bottomRight" activeCell="D9" sqref="D9"/>`, [largo, 12, 11, ...d.cortes.map(() => 13), 11, 13, 12, 12, 20], filas,
      `<autoFilter ref="A8:${L('est')}${F1}"/><mergeCells count="${uniones.length}">${uniones.map((u) => `<mergeCell ref="${u}"/>`).join('')}</mergeCells><conditionalFormatting sqref="${rango('est')}">${reglas}</conditionalFormatting>${k ? bajas(`${L('c0')}${F0}:${letra(C.c0 + k - 1)}${F1}`, 10) : ''}${bajas(rango('def'), 11)}${pie}`, `<tabColor rgb="${claro(t.cab, 1)}"/>`);

    // Segunda hoja: lo que se puede cambiar.
    const ayudas = ['Escribe tus notas en la otra hoja y los resultados se recalculan solos.', 'Las casillas con borde de color se pueden cambiar. Los pesos deben sumar 100 %.'];
    const p = [fila(1, 36, [[1, 'Pesos y meta', 'titulo'], [2, null, 'titulo'], [3, null, 'titulo']]), fila(2, 22, [[1, ayudas[1], 'sub'], [2, null, 'sub'], [3, null, 'sub']]), fila(3, 10, []), fila(4, 24, [[1, 'Cuánto vale cada nota', 'seccion']]), fila(5, 24, [[1, 'Evaluación', 'cabIzq'], [2, null, 'cab'], [3, 'Peso', 'cab']]),
      ...d.cortes.map((c, i) => fila(6 + i, 26, [[1, c.nombre, 'mat'], [2, null, 'txt'], [3, c.peso, 'editaPor']])),
      fila(6 + k, 24, [[1, 'Suma', 'mat'], [2, k ? { f: `IF(ROUND(SUM(C6:C${5 + k}),4)=1,"Correcto","Debe sumar 100 %")`, v: Math.round(d.cortes.reduce((s, c) => s + (c.peso ?? 0), 0) * 1e4) === 1e4 ? 'Correcto' : 'Debe sumar 100 %' } : null, 'txt'], [3, k ? { f: `SUM(C6:C${5 + k})`, v: Math.round(d.cortes.reduce((s, c) => s + (c.peso ?? 0), 0) * 1e4) / 1e4 } : null, 'suma']]), fila(7 + k, 10, []),
      fila(8 + k, 28, [[1, 'Nota con la que quieres terminar', 'mat'], [2, null, 'txt'], [3, UAX.META, 'editaNota']]), fila(9 + k, 10, []), fila(10 + k, 22, [[1, ayudas[0], 'ayuda']])];
    const u2 = ['A1:C1', 'A2:C2', `A${10 + k}:C${10 + k}`];
    const pesos = hoja(`><selection activeCell="C6" sqref="C6"/>`, [40, 24, 14], p, `<mergeCells count="3">${u2.map((u) => `<mergeCell ref="${u}"/>`).join('')}</mergeCells>${k ? `<conditionalFormatting sqref="B${6 + k}"><cfRule type="cellIs" dxfId="0" priority="1" operator="equal"><formula>"Correcto"</formula></cfRule><cfRule type="cellIs" dxfId="2" priority="2" operator="equal"><formula>"Debe sumar 100 %"</formula></cfRule></conditionalFormatting>` : ''}<dataValidations count="${k ? 2 : 1}">${k ? `<dataValidation type="decimal" allowBlank="1" showErrorMessage="1" errorTitle="Peso" error="Escribe un porcentaje entre 0 % y 100 %." sqref="C6:C${5 + k}"><formula1>0</formula1><formula2>1</formula2></dataValidation>` : ''}<dataValidation type="decimal" showErrorMessage="1" errorTitle="Meta" error="Escribe una nota entre 0 y 5." sqref="C${8 + k}"><formula1>0</formula1><formula2>5</formula2></dataValidation></dataValidations>${pie}`, `<tabColor rgb="${claro(t.acento, 1)}"/>`);

    const X = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>', R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships', T = 'application/vnd.openxmlformats-officedocument.spreadsheetml.';
    return zip([['[Content_Types].xml', `${X}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${T}sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="${T}worksheet+xml"/><Override PartName="/xl/worksheets/sheet2.xml" ContentType="${T}worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="${T}styles+xml"/></Types>`],
      ['_rels/.rels', `${X}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${R}/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
      ['xl/workbook.xml', `${X}<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="${R}"><sheets><sheet name="Notas" sheetId="1" r:id="rId1"/><sheet name="Pesos y meta" sheetId="2" r:id="rId2"/></sheets><definedNames><definedName name="_xlnm._FilterDatabase" localSheetId="0" hidden="1">Notas!$A$8:$${L('est')}$${F1}</definedName><definedName name="_xlnm.Print_Titles" localSheetId="0">Notas!$8:$8</definedName></definedNames><calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>`],
      ['xl/_rels/workbook.xml.rels', `${X}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${R}/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="${R}/worksheet" Target="worksheets/sheet2.xml"/><Relationship Id="rId3" Type="${R}/styles" Target="styles.xml"/></Relationships>`],
      ['xl/worksheets/sheet1.xml', notas], ['xl/worksheets/sheet2.xml', pesos], ['xl/styles.xml', estilos(t)]]);
  };
})();
