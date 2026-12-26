// Each map square travels as one file: a 4-byte header length, a JSON index { name: [offset, length] }, then the parts.
(function () {
  const packs = new Map();
  function open(key) {
    if (!packs.has(key)) {
      const p = fetch('pk/' + key + '.bin').then(r => { if (!r.ok) throw Error('pack ' + key + ' ' + r.status); return r.arrayBuffer(); }).then(b => { const n = new DataView(b).getUint32(0, true); return { at: 4 + n, index: JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), b }; });
      p.catch(() => packs.delete(key)); packs.set(key, p);
      if (packs.size > 12) packs.delete(packs.keys().next().value);
    } else { const p = packs.get(key); packs.delete(key); packs.set(key, p); }
    return packs.get(key);
  }
  // squareFile('sq/1310-3166.json') answers like fetch
  window.squareFile = async url => {
    const [dir, x, y, ext] = url.match(/(\w+)\/(\d+)-(\d+)\.(\w+)$/).slice(1), hi = dir === 'hi', key = hi ? (x >> 2) + '-' + (y >> 2) : x + '-' + y, p = await open(key), e = p.index[dir + '/' + x + '-' + y + '.' + ext];
    return e ? new Response(new Uint8Array(p.b, p.at + e[0], e[1]), { headers: { 'content-type': ext === 'jpg' ? 'image/jpeg' : 'application/json' } }) : new Response('', { status: 404 });
  };
})();
