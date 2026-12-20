// Painel · planilha do Excel (.xlsx) com o retrato do sistema na hora em que se baixa: Resumo, Gaiolas, Rotas e Vagas.
// Um .xlsx é um zip de arquivos XML; o painel monta tudo aqui mesmo, sem biblioteca e sem servidor.
// Abre no Excel e no Google Planilhas, com cabeçalho colorido, colunas na largura certa, filtro e a primeira linha fixa.
'use strict';

// ---------- zip sem compressão (o Excel aceita) ----------
const CRC32 = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function crc32(b) { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = CRC32[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
function zipar(arquivos) {
  const enc = new TextEncoder(), agora = new Date(), partes = [], central = [];
  const hora = (agora.getHours() << 11) | (agora.getMinutes() << 5) | (agora.getSeconds() >> 1);
  const data = ((agora.getFullYear() - 1980) << 9) | ((agora.getMonth() + 1) << 5) | agora.getDate();
  let pos = 0;
  for (const [caminho, texto] of arquivos) {
    const nome = enc.encode(caminho), d = enc.encode(texto), crc = crc32(d);
    const h = new DataView(new ArrayBuffer(30));
    h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, 0, true);
    h.setUint16(10, hora, true); h.setUint16(12, data, true); h.setUint32(14, crc, true);
    h.setUint32(18, d.length, true); h.setUint32(22, d.length, true); h.setUint16(26, nome.length, true); h.setUint16(28, 0, true);
    partes.push(new Uint8Array(h.buffer), nome, d);
    const c = new DataView(new ArrayBuffer(46));
    c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint16(10, 0, true);
    c.setUint16(12, hora, true); c.setUint16(14, data, true); c.setUint32(16, crc, true); c.setUint32(20, d.length, true); c.setUint32(24, d.length, true);
    c.setUint16(28, nome.length, true); c.setUint32(42, pos, true);
    central.push(new Uint8Array(c.buffer), nome);
    pos += 30 + nome.length + d.length;
  }
  const tam = central.reduce((t, x) => t + x.length, 0), fim = new DataView(new ArrayBuffer(22));
  fim.setUint32(0, 0x06054b50, true); fim.setUint16(8, arquivos.length, true); fim.setUint16(10, arquivos.length, true);
  fim.setUint32(12, tam, true); fim.setUint32(16, pos, true);
  return new Blob([...partes, ...central, new Uint8Array(fim.buffer)], {type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
}

// ---------- o livro: abas com linhas de células ----------
// Cada célula é um texto, um número ou {v, s} com o estilo (ESTILO abaixo). Linha vazia: [].
const ESTILO = {padrao: 0, cab: 1, titulo: 2, txt: 3, num: 4, caminho: 5, vaga: 6, stage: 7, nota: 8, forte: 9, grande: 10};
const XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
const NS = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main', NSR = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const escX = v => String(v).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c])).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '');
const coluna = n => { let s = ''; for (n++; n; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + (n - 1) % 26) + s; return s; };
const ESTILOS = `${XML}<styleSheet xmlns="${NS}">
<fonts count="5"><font><sz val="11"/><name val="Calibri"/><family val="2"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/><family val="2"/></font><font><b/><sz val="16"/><color rgb="FF2D3277"/><name val="Calibri"/><family val="2"/></font><font><b/><sz val="11"/><color rgb="FF13163A"/><name val="Calibri"/><family val="2"/></font><font><sz val="10"/><color rgb="FF5B6180"/><name val="Calibri"/><family val="2"/></font></fonts>
<fills count="6"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF2D3277"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFFFE680"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFCDEFD9"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFE6E9F2"/><bgColor indexed="64"/></patternFill></fill></fills>
<borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left style="thin"><color rgb="FFC9CEDD"/></left><right style="thin"><color rgb="FFC9CEDD"/></right><top style="thin"><color rgb="FFC9CEDD"/></top><bottom style="thin"><color rgb="FFC9CEDD"/></bottom><diagonal/></border></borders>
<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
<cellXfs count="11"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf><xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment vertical="center"/></xf><xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf><xf numFmtId="0" fontId="3" fillId="3" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf><xf numFmtId="0" fontId="3" fillId="4" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf><xf numFmtId="0" fontId="3" fillId="5" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf><xf numFmtId="0" fontId="4" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="0" fontId="3" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment vertical="center"/></xf><xf numFmtId="0" fontId="3" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf></cellXfs>
<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>
</styleSheet>`;

/** abas: [{nome, larguras: [..], linhas: [[célula]], cab: nº da linha do cabeçalho da tabela com filtro (1 = primeira) ou 0}] */
function livro(abas) {
  const textos = [], idx = new Map();
  const texto = v => { if (!idx.has(v)) { idx.set(v, textos.length); textos.push(v); } return idx.get(v); };
  const folhas = abas.map((a, na) => {
    let maxCol = 0;
    const linhas = a.linhas.map((l, i) => {
      maxCol = Math.max(maxCol, l.length);
      const cs = l.map((cel, j) => {
        if (cel === null || cel === undefined || cel === '') return '';
        const o = typeof cel === 'object' ? cel : {v: cel}, s = o.s == null ? (typeof o.v === 'number' ? ESTILO.num : ESTILO.txt) : o.s, ref = coluna(j) + (i + 1);
        return typeof o.v === 'number' ? `<c r="${ref}" s="${s}"><v>${o.v}</v></c>` : `<c r="${ref}" s="${s}" t="s"><v>${texto(String(o.v))}</v></c>`;
      }).join('');
      return `<row r="${i + 1}"${i + 1 === a.cab ? ' ht="30" customHeight="1"' : ''}>${cs}</row>`;
    }).join('');
    const ult = `${coluna(Math.max(0, maxCol - 1))}${Math.max(a.cab, a.linhas.length)}`;
    const fixa = a.cab ? `<pane ySplit="${a.cab}" topLeftCell="A${a.cab + 1}" activePane="bottomLeft" state="frozen"/><selection pane="bottomLeft" activeCell="A${a.cab + 1}" sqref="A${a.cab + 1}"/>` : '';
    const filtro = a.cab && a.linhas.length > a.cab ? `<autoFilter ref="A${a.cab}:${ult}"/>` : '';
    return {xml: `${XML}<worksheet xmlns="${NS}" xmlns:r="${NSR}"><dimension ref="A1:${ult}"/><sheetViews><sheetView workbookViewId="0"${na ? '' : ' tabSelected="1"'} zoomScale="110" zoomScaleNormal="110">${fixa}</sheetView></sheetViews><sheetFormatPr defaultRowHeight="18" customHeight="1"/><cols>${a.larguras.map((w, j) => `<col min="${j + 1}" max="${j + 1}" width="${w}" customWidth="1"/>`).join('')}</cols><sheetData>${linhas}</sheetData>${filtro}<pageMargins left="0.5" right="0.5" top="0.6" bottom="0.6" header="0.3" footer="0.3"/><pageSetup orientation="landscape" fitToWidth="1" fitToHeight="0"/></worksheet>`,
      filtro: filtro ? `<definedName name="_xlnm._FilterDatabase" localSheetId="${na}" hidden="1">'${a.nome}'!$A$${a.cab}:$${ult.replace(/\d+$/, '')}$${ult.replace(/^[A-Z]+/, '')}</definedName>` : ''};
  });
  const n = abas.length, nomes = folhas.map(f => f.filtro).join('');
  return zipar([
    ['[Content_Types].xml', `${XML}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/><Override PartName="/xl/sharedStrings.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sharedStrings+xml"/>${folhas.map((f, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`],
    ['_rels/.rels', `${XML}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${NSR}/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ['xl/workbook.xml', `${XML}<workbook xmlns="${NS}" xmlns:r="${NSR}"><bookViews><workbookView activeTab="0"/></bookViews><sheets>${abas.map((a, i) => `<sheet name="${escX(a.nome)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets>${nomes ? `<definedNames>${nomes}</definedNames>` : ''}</workbook>`],
    ['xl/_rels/workbook.xml.rels', `${XML}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${abas.map((a, i) => `<Relationship Id="rId${i + 1}" Type="${NSR}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${n + 1}" Type="${NSR}/styles" Target="styles.xml"/><Relationship Id="rId${n + 2}" Type="${NSR}/sharedStrings" Target="sharedStrings.xml"/></Relationships>`],
    ['xl/styles.xml', ESTILOS],
    ...folhas.map((f, i) => [`xl/worksheets/sheet${i + 1}.xml`, f.xml]),
    ['xl/sharedStrings.xml', `${XML}<sst xmlns="${NS}" count="${textos.length}" uniqueCount="${textos.length}">${textos.map(t => `<si><t xml:space="preserve">${escX(t)}</t></si>`).join('')}</sst>`],
  ]);
}

// ---------- o retrato do sistema ----------
const SITUACAO = {arm: ['No stage', ESTILO.stage], cam: ['A caminho', ESTILO.caminho], ok: ['Na vaga', ESTILO.vaga]};
const hm = t => t ? new Date(t).toLocaleTimeString('pt-BR', {hour: '2-digit', minute: '2-digit'}) : '';
const localDe = c => c.area === 'n' || !c.side ? 'Sem stage' : c.rua === 0 ? 'XPT' : c.area === 's' ? `Sombra da rua ${c.rua}` : `Rua ${c.rua}`;
const posicaoDe = c => c.area === 'r' ? `fileira de ${c.pos < 9 ? 'cima' : 'baixo'}, posição ${9 - (c.pos % 9)} a partir da esteira` : c.area === 'i' ? `ilhota ${5 - c.pos} a partir da carretilha` : c.area === 's' ? 'sombra' : '';
function retrato() {
  const todas = S.cages.concat(SEM), RMp = routes(), rotas = [...RMp.values()].filter(R => R.N || R.cam.length || R.exp).sort((a, b) => byCode(a.code, b.code));
  const cont = st => todas.filter(c => c.st === st).length, quando = new Date();
  const naVagaPor = new Map();                       // vaga → gaiolas que chegaram nela
  for (const c of todas) if (c.st === 'ok' && c.vg) { if (!naVagaPor.has(c.vg)) naVagaPor.set(c.vg, []); naVagaPor.get(c.vg).push(c); }
  const ruas = sd => { let n = 0; for (let r = 1; r <= 7; r++) if (ruaInfo(sd, r).all.length) n++; return n; };
  const completas = rotas.filter(R => !R.N && !R.cam.length && R.exp).length;
  const cab = l => l.map(v => ({v, s: ESTILO.cab}));
  const forte = v => ({v, s: ESTILO.forte}), grande = v => ({v, s: ESTILO.grande});

  const resumo = [
    [{v: 'Volumoso · retrato do sistema', s: ESTILO.titulo}],
    [{v: `Dia ${fmtDia(S.dia)} · baixado às ${hm(quando.getTime())}`, s: ESTILO.nota}],
    [],
    cab(['Situação', 'Gaiolas']),
    [forte('No stage (para sair para a vaga)'), grande(cont('arm'))],
    [forte('   · na sombra'), grande(S.cages.filter(c => c.st === 'arm' && c.area === 's').length)],
    [forte('A caminho da vaga'), grande(cont('cam'))],
    [forte('Chegaram na vaga'), grande(cont('ok'))],
    [forte('Total do dia'), grande(todas.length)],
    [],
    cab(['Rotas', 'Quantidade']),
    [forte('Rotas do dia'), grande(rotas.length)],
    [forte('Completas (todas as gaiolas chegaram)'), grande(completas)],
    [forte('Em andamento'), grande(rotas.filter(R => R.cam.length || (R.exp && R.N)).length)],
    [forte('Ruas com gaiola · Lado B'), grande(ruas('B'))],
    [forte('Ruas com gaiola · Lado A'), grande(ruas('A'))],
    [],
    cab(['Corredor de vagas', 'Vagas', 'Ocupadas', 'Gaiolas na vaga', 'Rotas']),
    ...CORREDORES.map(k => {
      let oc = 0, n = 0; const rs = new Set();
      for (let v = k.de; v <= k.ate; v++) { const cs = naVagaPor.get(v) || []; if (cs.length) oc++; n += cs.length; cs.forEach(c => c.r.forEach(x => rs.add(x))); }
      return [forte(`Vagas ${k.de} a ${k.ate}`), k.ate - k.de + 1, oc, n, [...rs].sort(byCode).join(', ')];
    }),
    [],
    cab(['Rua', 'Lado B · gaiolas', 'Lado A · gaiolas']),
    ...[1, 2, 3, 4, 5, 6, 7].map(r => [forte(`Rua ${r}`), ruaInfo('B', r).all.length, ruaInfo('A', r).all.length]),
  ];

  const ordemSt = {arm: 0, cam: 1, ok: 2};
  const gaiolas = [cab(['Rota', 'QR da gaiola', 'Situação', 'Lado', 'Local', 'Posição', 'Vaga', 'Stage', 'Quem stageou', 'Saída', 'Quem deu saída', 'Chegada', 'Quem deu chegada'])]
    .concat(todas.slice().sort((a, b) => byCode(a.r[0], b.r[0]) || ordemSt[a.st] - ordemSt[b.st] || a.t - b.t).map(c => {
      const [st, es] = SITUACAO[c.st] || [c.st, ESTILO.txt];
      return [forte(lbl(c)), c.g || '', {v: st, s: es}, c.side ? SIDE[c.side] : '', localDe(c), posicaoDe(c), c.vg ? {v: c.vg, s: ESTILO.num} : '', hm(c.t), c.ns || '', hm(c.ts), c.nsa || '', hm(c.tc), c.nc || ''];
    }));

  const rotasL = [cab(['Rota', 'Lado', 'Local', 'No stage', 'Na sombra', 'A caminho', 'Chegaram', 'Total', 'Vaga', 'Situação'])]
    .concat(rotas.map(R => {
      const sit = R.N ? (R.cam.length || R.exp ? ['Saindo', ESTILO.caminho] : ['No stage', ESTILO.stage]) : R.cam.length ? ['A caminho', ESTILO.caminho] : ['Completa', ESTILO.vaga];
      return [forte(R.code), SIDE[R.side] || '', R.rua ? `Rua ${R.rua}` : 'XPT', R.N, R.som.length, R.cam.length, R.exp, R.N + R.cam.length + R.exp, R.vagas.length === 1 ? {v: R.vagas[0], s: ESTILO.num} : R.vagas.slice().sort((a, b) => a - b).join(', '), {v: sit[0], s: sit[1]}];
    }));

  const vagasL = [cab(['Vaga', 'Corredor', 'Rotas', 'Gaiolas', 'Última chegada', 'Ainda a caminho'])];
  for (let v = 1; v <= 64; v++) {
    const cs = naVagaPor.get(v) || [], k = CORREDORES[corredorDa(v)], rs = [...new Set(cs.flatMap(c => c.r))].sort(byCode);
    const vindo = rs.length ? todas.filter(c => c.st === 'cam' && c.r.some(x => rs.includes(x))).length : 0;
    vagasL.push([{v, s: ESTILO.grande}, `${k.de} a ${k.ate}`, rs.join(', '), cs.length ? {v: cs.length, s: ESTILO.vaga} : 0, hm(Math.max(0, ...cs.map(c => c.tc || 0))), vindo ? {v: vindo, s: ESTILO.caminho} : '']);
  }
  return [
    {nome: 'Resumo', larguras: [38, 16, 12, 18, 40], linhas: resumo, cab: 0},
    {nome: 'Gaiolas', larguras: [16, 13, 13, 9, 18, 44, 7, 8, 18, 8, 18, 9, 18], linhas: gaiolas, cab: 1},
    {nome: 'Rotas', larguras: [14, 9, 10, 10, 11, 11, 11, 8, 14, 13], linhas: rotasL, cab: 1},
    {nome: 'Vagas', larguras: [8, 11, 30, 10, 15, 16], linhas: vagasL, cab: 1},
  ];
}
function baixarPlanilha() {
  const a = document.createElement('a'), d = new Date(), z = n => String(n).padStart(2, '0');
  a.href = URL.createObjectURL(livro(retrato()));
  a.download = `volumoso-${S.dia || 'hoje'}-${z(d.getHours())}${z(d.getMinutes())}.xlsx`;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1500);
  toast('Planilha baixada: o retrato do sistema agora');
}
