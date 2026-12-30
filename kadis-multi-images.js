/* KADIS admin: extra pictures with colour names. Loaded at the end of the admin page. */
(function () {
  const MAX_EXTRA = 12;
  let gallery = []; // { url, file, color }

  // 1) build the UI just above the "Description" title
  const titles = [...document.querySelectorAll('#view-edit .section-title')];
  const descTitle = titles.find(t => /^Description/i.test(t.textContent.trim()));
  const box = document.createElement('div');
  box.innerHTML =
    '<div class="section-title">More pictures &amp; colours</div>' +
    '<div class="field" style="margin-bottom:10px"><label for="fMainColor">Colour of the main picture (optional)</label>' +
    '<input type="text" id="fMainColor" maxlength="40" placeholder="e.g. Black"></div>' +
    '<div id="galRows"></div>' +
    '<label class="btn sm" for="galFile" style="cursor:pointer">+ Add pictures</label>' +
    '<input type="file" id="galFile" accept="image/*" multiple hidden>' +
    '<div class="hint" style="margin-top:8px">Select several at once. Type the colour name under each picture (e.g. Red, Blue). Up to ' + MAX_EXTRA + '.</div>';
  descTitle.parentNode.insertBefore(box, descTitle);
  $('fMainColor').addEventListener('input', markDirty);

  function render() {
    const wrap = $('galRows'); wrap.innerHTML = '';
    wrap.style.cssText = 'display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:12px;margin-bottom:12px';
    gallery.forEach((g, i) => {
      const c = document.createElement('div');
      c.style.cssText = 'border:1px solid var(--line-bright);border-radius:12px;padding:8px;background:var(--bg)';
      const img = document.createElement('img');
      img.src = g.file ? URL.createObjectURL(g.file) : g.url;
      img.style.cssText = 'width:100%;height:110px;object-fit:cover;border-radius:8px;display:block;margin-bottom:8px';
      const inp = document.createElement('input');
      inp.type = 'text'; inp.maxLength = 40; inp.placeholder = 'Colour'; inp.value = g.color || '';
      inp.addEventListener('input', () => { g.color = inp.value; markDirty(); });
      const rm = document.createElement('button');
      rm.type = 'button'; rm.className = 'btn sm danger'; rm.textContent = 'Remove'; rm.style.marginTop = '6px';
      rm.addEventListener('click', () => { gallery.splice(i, 1); render(); markDirty(); });
      c.append(img, inp, rm); wrap.appendChild(c);
    });
  }

  $('galFile').addEventListener('change', async e => {
    for (const f of e.target.files) {
      if (gallery.length >= MAX_EXTRA) { toast('Up to ' + MAX_EXTRA + ' extra pictures.', 'error'); break; }
      try { await shrinkImage(f); gallery.push({ file: f, color: '' }); }
      catch (err) { toast(err.message, 'error'); }
    }
    e.target.value = ''; render(); markDirty();
  });

  // 2) functions called from the admin page
  window.resetGallery = function () { gallery = []; $('fMainColor').value = ''; render(); };

  window.loadGallery = async function (productId, row) {
    $('fMainColor').value = (row && row.image_color) || '';
    const { data } = await sb.from('product_images').select('image_url,color_label,sort_order')
      .eq('product_id', productId).order('sort_order');
    gallery = (data || []).map(r => ({ url: r.image_url, color: r.color_label || '' }));
    render();
  };

  window.saveGallery = async function (productId) {
    const out = [];
    for (let i = 0; i < gallery.length; i++) {
      const g = gallery[i];
      const url = g.file ? await uploadImage(g.file) : g.url;
      out.push({ product_id: productId, image_url: url, color_label: (g.color || '').trim() || null, sort_order: i });
    }
    const del = await sb.from('product_images').delete().eq('product_id', productId);
    if (del.error) throw new Error('Pictures: ' + del.error.message);
    if (out.length) {
      const ins = await sb.from('product_images').insert(out);
      if (ins.error) throw new Error('Pictures: ' + ins.error.message);
    }
  };
})();
