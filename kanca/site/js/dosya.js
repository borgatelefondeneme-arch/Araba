/* Kanca: diziyi Word dosyası olarak verir. Paketleyici yok: .docx, sıkıştırılmamış bir zip içinde XML'dir. */
{
  const kod = s => String(s ?? '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const TABLO = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
  const crc = b => { let c = 0xffffffff; for (let i = 0; i < b.length; i++) c = TABLO[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  /* dosyalar: [[ad, metin ya da bayt]] */
  function zip(dosyalar) {
    const y = new TextEncoder(), parca = [], dizin = []; let yer = 0;
    const baslik = (imza, n, alan) => { const d = new DataView(new ArrayBuffer(n)); d.setUint32(0, imza, true); for (const [o, b, v] of alan) b === 2 ? d.setUint16(o, v, true) : d.setUint32(o, v, true); return new Uint8Array(d.buffer); };
    for (const [ad, ic] of dosyalar) {
      const a = y.encode(ad), v = typeof ic === 'string' ? y.encode(ic) : ic, c = crc(v), n = v.length, tarih = (2026 - 1980) << 9 | 1 << 5 | 1;
      parca.push(baslik(0x04034b50, 30, [[4, 2, 20], [6, 2, 0x800], [12, 2, tarih], [14, 4, c], [18, 4, n], [22, 4, n], [26, 2, a.length]]), a, v);
      dizin.push(baslik(0x02014b50, 46, [[4, 2, 20], [6, 2, 20], [8, 2, 0x800], [14, 2, tarih], [16, 4, c], [20, 4, n], [24, 4, n], [28, 2, a.length], [42, 4, yer]]), a); yer += 30 + a.length + n;
    }
    const db = dizin.reduce((t, d) => t + d.length, 0); return new Blob([...parca, ...dizin, baslik(0x06054b50, 22, [[8, 2, dosyalar.length], [10, 2, dosyalar.length], [12, 4, db], [16, 4, yer]])], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
  }
  const BAS = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>', W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"';
  const kos = (m, o = {}) => `<w:r>${o.k || o.i ? `<w:rPr>${o.k ? '<w:b/>' : ''}${o.i ? '<w:i/>' : ''}</w:rPr>` : ''}<w:t xml:space="preserve">${kod(m)}</w:t></w:r>`;
  /* parça: düz metin ya da [metin, {k: kalın, i: eğik}] dizisi */
  const par = (stil, ...p) => `<w:p><w:pPr><w:pStyle w:val="${stil}"/></w:pPr>${p.map(x => Array.isArray(x) ? kos(...x) : kos(x)).join('')}</w:p>`;
  const resim = (id, no, w, h, ad) => { const e = 9525, x = Math.round(w * e), y = Math.round(h * e); return `<w:p><w:pPr><w:pStyle w:val="Afis"/></w:pPr><w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${x}" cy="${y}"/><wp:docPr id="${no}" name="Resim ${no}" descr="${kod(ad)}"/><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="${no}" name="r${no}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="${id}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${x}" cy="${y}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>`; };
  const stil = (id, ad, ek, r = '', ust = 'Normal') => `<w:style w:type="paragraph"${id === 'Normal' ? ' w:default="1"' : ''} w:styleId="${id}"><w:name w:val="${ad}"/>${id === 'Normal' ? '' : `<w:basedOn w:val="${ust}"/>`}<w:qFormat/><w:pPr>${ek}</w:pPr><w:rPr>${r}</w:rPr></w:style>`;
  const STIL = `${BAS}<w:styles ${W}><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Calibri" w:eastAsia="Calibri"/><w:sz w:val="22"/><w:lang w:val="tr-TR"/></w:rPr></w:rPrDefault></w:docDefaults>${[
    stil('Normal', 'Normal', '<w:spacing w:after="120" w:line="276" w:lineRule="auto"/>'), stil('Title', 'Title', '<w:spacing w:after="60"/><w:jc w:val="center"/>', '<w:b/><w:sz w:val="52"/>'), stil('Subtitle', 'Subtitle', '<w:spacing w:after="240"/><w:jc w:val="center"/>', '<w:i/><w:sz w:val="26"/><w:color w:val="555555"/>'),
    stil('Heading1', 'heading 1', '<w:keepNext/><w:pageBreakBefore/><w:spacing w:before="0" w:after="160"/><w:outlineLvl w:val="0"/>', '<w:b/><w:sz w:val="34"/><w:color w:val="7A1230"/>'), stil('Heading2', 'heading 2', '<w:keepNext/><w:spacing w:before="240" w:after="60"/><w:outlineLvl w:val="1"/>', '<w:b/><w:sz w:val="24"/>'),
    stil('Afis', 'Afiş', '<w:spacing w:after="200"/><w:jc w:val="center"/>'), stil('Sahne', 'Sahne', '<w:keepNext/><w:pBdr><w:bottom w:val="single" w:sz="4" w:space="1" w:color="999999"/></w:pBdr><w:spacing w:before="280" w:after="100"/>', '<w:b/>'), stil('Aksiyon', 'Aksiyon', '<w:spacing w:after="100"/>'),
    stil('Konusan', 'Konuşan', '<w:keepNext/><w:spacing w:before="120" w:after="0"/><w:ind w:left="2600"/>', '<w:b/>'), stil('Replik', 'Replik', '<w:spacing w:after="100"/><w:ind w:left="1500" w:right="1500"/>')].join('')}</w:styles>`;
  const bayt = u => { const s = atob(u.split(',')[1]), b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return b; };

  /* sunum dosyası: künye, karakterler, sezon planı, izlenen yolun senaryoları */
  async function sunum(d, son) {
    const { mekanAd, nesneAd, DAD } = K.senaryo.adlar, buyuk = m => String(m).toLocaleUpperCase('tr'), g = [], ek = []; let no = 0;
    const koyResim = (u, w, h, ad) => { if (!/^data:image\/(png|jpeg)/.test(u || '')) return; no++; ek.push([`r${no}`, `media/r${no}.${/png/.test(u.slice(0, 16)) ? 'png' : 'jpeg'}`, bayt(u)]); g.push(resim(`r${no}`, no, w, h, ad)); };
    try { const u = await K.p.afis(d, 540, 760), i = new Image(); i.src = u; await i.decode(); const c = document.createElement('canvas'); c.width = i.naturalWidth; c.height = i.naturalHeight; c.getContext('2d').drawImage(i, 0, 0); koyResim(c.toDataURL('image/jpeg', .86), 300, Math.round(300 * c.height / c.width), `${d.baslik} afişi`); } catch { }
    g.push(par('Title', d.baslik), par('Subtitle', d.slogan || ''), par('Normal', d.ozet || ''), par('Normal', ['Biçim: ', { k: 1 }], `dikey dizi, ${d.yay.length} bölüm, bölüm başına yaklaşık bir dakika, her bölümün sonunda izleyici kararı`));
    g.push(par('Heading1', 'Karakterler')); for (const x of d.kadro) g.push(par('Heading2', x.ad), par('Normal', x.rol), par('Normal', ['İstediği: ', { k: 1 }], x.istek || ''), par('Normal', ['Sırrı: ', { k: 1 }], x.sir || ''));
    g.push(par('Heading1', 'Sezon planı')); for (const y of K.oda.yayi(d, son)) g.push(par('Heading2', `${y.no}. bölüm: ${y.baslik}`), par('Normal', y.olay), par('Normal', ['Kanca: ', { k: 1 }], y.kanca || ''));
    for (const y of K.oda.yolListe(son)) { const b = d.bolumler[y]; if (!b) continue; const s = K.oda.yolSecim(d, y); g.push(par('Heading1', K.izle.bolumAdi(b, y))); if (s) g.push(par('Normal', ['İzleyicinin kararı: ', { k: 1 }], s.etiket)); let m = null, sn = 0;
      for (const p of b.planlar) { const yeni = p.mekan || m || 'mutfak'; if (yeni !== m) { m = yeni; g.push(par('Sahne', `${++sn}. ${buyuk(mekanAd(m))}`)); }
        if (p.t === 'yer') g.push(par('Aksiyon', p.yazi ? `Ekranda yazı: ${p.yazi}` : 'Mekânı görürüz.')); else if (p.t === 'esya') g.push(par('Aksiyon', `Yakın çekim: ${nesneAd(p.esya).toLocaleLowerCase('tr')}${p.kimden ? ` (${p.kimden})` : ''}${p.yuz ? `, ${p.yuz}${p.yuz2 ? ' ve ' + p.yuz2 : ''}` : ''}.${p.yazi ? ` Yazan: “${p.yazi}”` : ''}`)); else if (p.t === 'bakis') g.push(par('Aksiyon', p.karsi ? `${p.kim} ile ${p.karsi} göz göze gelir.` : `${p.kim} ${p.dis ? 'dinler' : 'bakar'}, ${DAD[p.duygu].toLocaleLowerCase('tr')}.`));
        if (p.hareket) g.push(par('Aksiyon', `${p.kim} ${{ girer: 'girer', cikar: 'çıkar', yaklasir: 'yaklaşır', irkilir: 'irkilir', egilir: 'başını eğer', coker: 'diz çöker' }[p.hareket]}.`)); if (p.soz) g.push(par('Konusan', `${buyuk(p.dis || p.kim)}${p.dis ? ' (kadraj dışı)' : p.t === 'ic' ? ' (iç ses)' : p.t === 'esya' || p.t === 'yer' ? ' (ses)' : ''}`), par('Replik', p.soz)); }
      if (b.son) g.push(par('Sahne', 'İZLEYİCİYE SORU'), par('Aksiyon', b.son.soru), par('Aksiyon', `A: ${b.son.a.etiket}`), par('Aksiyon', `B: ${b.son.b.etiket}`)); }
    const R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships', P = 'http://schemas.openxmlformats.org/package/2006';
    return zip([['[Content_Types].xml', `${BAS}<Types xmlns="${P}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="jpeg" ContentType="image/jpeg"/><Default Extension="png" ContentType="image/png"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/></Types>`],
      ['_rels/.rels', `${BAS}<Relationships xmlns="${P}/relationships"><Relationship Id="rId1" Type="${R}/officeDocument" Target="word/document.xml"/></Relationships>`],
      ['word/document.xml', `${BAS}<w:document ${W} xmlns:r="${R}" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><w:body>${g.join('')}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1300" w:right="1300" w:bottom="1300" w:left="1300" w:header="700" w:footer="700" w:gutter="0"/></w:sectPr></w:body></w:document>`],
      ['word/_rels/document.xml.rels', `${BAS}<Relationships xmlns="${P}/relationships"><Relationship Id="stil" Type="${R}/styles" Target="styles.xml"/>${ek.map(([id, y]) => `<Relationship Id="${id}" Type="${R}/image" Target="${y}"/>`).join('')}</Relationships>`],
      ['word/styles.xml', STIL], ...ek.map(([, y, b]) => ['word/' + y, b])]);
  }
  K.dosya = { zip, sunum };
}
