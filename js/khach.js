    const $ = s => document.querySelector(s);
    const $$ = s => document.querySelectorAll(s);
    const USERS_KEY = 'sc_users', SESSION_KEY = 'sc_user', BOOK_KEY = 'sc_bookings', PROFILE_KEY = 'sc_profiles';
    const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/, PHONE_RE = /^(0|\+84)\d{9}$/;
    const normId = v => v.trim().toLowerCase().replace(/\s+/g, '');
    const validId = v => EMAIL_RE.test(v) || PHONE_RE.test(v);
    const pad = n => String(n).padStart(2, '0');
    const fmt = n => n.toLocaleString('vi-VN') + 'đ/giờ';
    const fmtVnd = n => n.toLocaleString('vi-VN') + 'đ';
    const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const noAccent = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').toLowerCase();
    const isoDate = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    const fmtDM = d => `${pad(d.getDate())}/${pad(d.getMonth() + 1)}`;
    const icon = (id, cls = '') => `<svg class="ic ${cls}" aria-hidden="true"><use href="#${id}"/></svg>`;

    function safeGet(k) { return SC.read(k); }
    function safeSet(k, v) { return SC.write(k, v); }
    function getUsers() {
      let u = safeGet(USERS_KEY); if (!Array.isArray(u)) u = [];
      if (!u.some(x => x.id === 'demo@sportcourt.vn')) u.push({ name: 'Khách demo', id: 'demo@sportcourt.vn', pw: '123456' });
      return u;
    }

    let toastTimer;
    function toast(msg, undoFn) {
      const t = $('#toast');
      t.innerHTML = `<span>${esc(msg)}</span>` + (undoFn ? `<button type="button" class="undo-btn">Hoàn tác</button>` : '');
      if (undoFn) t.querySelector('.undo-btn').addEventListener('click', () => { undoFn(); t.classList.remove('show'); });
      t.classList.add('show');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => t.classList.remove('show'), undoFn ? 4500 : 2600);
    }

    function setError(input, msg) {
      const f = input.closest('.field'); if (!f) return;
      f.classList.toggle('bad', !!msg);
      const e = f.querySelector('.err'); if (e) e.textContent = msg || '';
    }

    /* ============ DỮ LIỆU 32 SÂN (4 TRANG x 8 SÂN) ============ */
    const TYPES = { bongda: 'Bóng đá', bongchuyen: 'Bóng chuyền', caulong: 'Cầu lông', pickleball: 'Pickleball' };
    const TYPE_IC = { bongda: 'ic-sport', bongchuyen: 'ic-sport', caulong: 'ic-racket', pickleball: 'ic-racket' };
    const AMENITY_POOL = [
      ['Có mái che', 'Xác nhận ngay'],
      ['Đèn LED', 'Xác nhận ngay'],
      ['Có mái che', 'Đèn LED'],
      ['Bãi đỗ xe', 'Xác nhận ngay']
    ];
    const LOCATIONS = {
      'Hà Nội': ['Phường Mỹ Đình', 'Phường Cầu Giấy', 'Phường Hoàng Mai', 'Phường Hà Đông', 'Phường Thanh Xuân'],
      'TP. Hồ Chí Minh': ['Phường Tân Bình', 'Phường Thủ Đức', 'Phường Gò Vấp'],
      'Đà Nẵng': ['Phường Hải Châu', 'Phường Sơn Trà']
    };
    const SLOT_POOL = ['14:00', '15:00', '16:00', '17:00', '18:00', '19:00', '20:00', '21:00'];
    let COURTS = SC.getCourts();
    function refreshCourts() {
      COURTS = SC.getCourts();
      if (det.court) {
        det.court = COURTS.find(c => String(c.id) === String(det.court.id)) || det.court;
        if (det.days.length) { renderSchedule(); renderPicked(); }
      }
      return COURTS;
    }
    const OPTIONS = {
      type: [{ v: 'bongda', t: 'Bóng đá' }, { v: 'bongchuyen', t: 'Bóng chuyền' }, { v: 'caulong', t: 'Cầu lông' }, { v: 'pickleball', t: 'Pickleball' }],
      rating: [{ v: '4-5', t: 'Từ 4 sao trở lên' }, { v: '3-4', t: 'Từ 3 đến 4 sao' }],
      price: [{ v: 'lt100', t: 'Dưới 100.000đ' }, { v: '100-300', t: '100.000đ – 300.000đ' }, { v: 'gt300', t: 'Trên 300.000đ' }]
    };
    const DEFAULT_LBL = { type: 'Môn thể thao', rating: 'Đánh giá', price: 'Mức giá', area: 'Khu vực' };
    const state = { type: '', rating: '', price: '', province: '', ward: '', q: '', hours: '', sort: 'popular', page: 1 };
    const PER_PAGE = 8;

    function art(type) {
      const p = 'stroke="#fff" stroke-width="2" fill="none" opacity=".85"';
      if (type === 'bongda') return `<svg viewBox="0 0 300 130" preserveAspectRatio="xMidYMid slice"><rect width="300" height="130" fill="#2e7d32"/><rect x="18" y="18" width="264" height="94" ${p}/><line x1="150" y1="18" x2="150" y2="112" ${p}/><circle cx="150" cy="65" r="18" ${p}/></svg>`;
      if (type === 'caulong') return `<svg viewBox="0 0 300 130" preserveAspectRatio="xMidYMid slice"><rect width="300" height="130" fill="#0f766e"/><rect x="30" y="20" width="240" height="90" ${p}/><line x1="150" y1="20" x2="150" y2="110" ${p}/><line x1="30" y1="65" x2="270" y2="65" ${p}/></svg>`;
      if (type === 'pickleball') return `<svg viewBox="0 0 300 130" preserveAspectRatio="xMidYMid slice"><rect width="300" height="130" fill="#1d4ed8"/><rect x="28" y="20" width="244" height="90" ${p}/><line x1="150" y1="20" x2="150" y2="110" stroke="#fff" stroke-width="3"/><line x1="95" y1="20" x2="95" y2="110" ${p}/><line x1="205" y1="20" x2="205" y2="110" ${p}/></svg>`;
      return `<svg viewBox="0 0 300 130" preserveAspectRatio="xMidYMid slice"><rect width="300" height="130" fill="#c2410c"/><rect x="30" y="20" width="240" height="90" ${p}/><line x1="150" y1="20" x2="150" y2="110" stroke="#fff" stroke-width="3"/></svg>`;
    }

    /* ============ ĐIỀU HƯỚNG & ĐĂNG NHẬP ============ */
    let afterLoginAction = null;
    function syncAuthUI() {
      const ses = safeGet(SESSION_KEY);
      $('#btnOpenLogin').hidden = !!ses;
      $('#userMenuHost').hidden = !ses;
      if (ses) $('#userNameLbl').textContent = ses.name;
      refreshCart();
    }
    function openAuth(tab = 'login', cb = null) {
      afterLoginAction = cb;
      document.querySelectorAll('#mdAuth .tab').forEach(t => t.classList.toggle('on', t.dataset.tab === tab));
      $('#formLogin').hidden = tab !== 'login';
      $('#formRegister').hidden = tab !== 'register';
      $('#mdAuth').hidden = false;
    }
    function showView(view) {
      $('#view-search').hidden = view !== 'home';
      $('#view-detail').hidden = view !== 'detail';
      $('#view-orders').hidden = view !== 'my';
      document.querySelectorAll('.customer-extra-view').forEach(section => { section.hidden = section.id !== 'view-' + view; });
      $('#navBack').hidden = view === 'home';
      $('#navSearchWrap').hidden = view !== 'home';
      window.scrollTo(0, 0);
    }
    function goHome(){
      if(location.hash!=='#view-search')location.hash='#view-search';
      else{refreshCourts();render();showView('home')}
    }
    $('#navLogo').addEventListener('click', e => { e.preventDefault(); goHome(); });
    $('#navBack').addEventListener('click', goHome);
    $('#dtCrumb').addEventListener('click', e => { e.preventDefault(); goHome(); });
    $('#btnOpenLogin').addEventListener('click', () => openAuth('login'));
    document.querySelectorAll('#mdAuth .tab').forEach(t => t.addEventListener('click', () => openAuth(t.dataset.tab, afterLoginAction)));
    document.querySelectorAll('.eye').forEach(b => b.addEventListener('click', () => { const i = document.getElementById(b.dataset.eye); i.type = i.type === 'password' ? 'text' : 'password'; }));

    $('#formLogin').addEventListener('submit', e => {
      e.preventDefault();
      const id = normId($('#lgId').value), pw = $('#lgPw').value;
      const user = SC.login(id, pw);
      if (!user) { $('#msgLogin').className = 'form-msg show error'; $('#msgLogin').textContent = 'Tài khoản hoặc mật khẩu không chính xác.'; return; }
      if (user.role !== 'customer') { location.replace(SC.HOME[user.role]); return; }
      closeModals(); syncAuthUI();
      toast('Đăng nhập thành công! Chào mừng ' + user.name);
      if (afterLoginAction) { const fn = afterLoginAction; afterLoginAction = null; fn(); }
    });

    $('#formRegister').addEventListener('submit', e => {
      e.preventDefault();
      const name = $('#rgName').value.trim(), id = normId($('#rgId').value), pw = $('#rgPw').value;
      const msg = $('#msgRegister');
      if (!name || !id || !pw) {
        msg.className = 'form-msg show error'; msg.textContent = 'Vui lòng nhập đầy đủ họ tên, email và mật khẩu.';
        return;
      }
      if (name.length < 2 || !validId(id) || pw.length < 6) {
        msg.className = 'form-msg show error'; msg.textContent = 'Thông tin không đúng định dạng hoặc mật khẩu dưới 6 ký tự.';
        return;
      }
      if (!SC.register(name, id, pw, 'customer')) { msg.className = 'form-msg show error'; msg.textContent = 'Tài khoản đã tồn tại hoặc không thể lưu.'; return; }
      e.target.reset();
      openAuth('login');
      $('#lgId').value = id;
      $('#msgRegister').className = 'form-msg';
      $('#msgRegister').textContent = '';
      $('#msgLogin').className = 'form-msg show ok';
      $('#msgLogin').textContent = 'Tạo tài khoản thành công';
      toast('Tạo tài khoản thành công');
    });

    /* ============ LỌC, SẮP XẾP & HIỂN THỊ DANH SÁCH SÂN ============ */
    function filtered() {
      const q = noAccent(state.q.trim());
      const res = COURTS.filter(c => {
        const range = state.hours === 'morning' ? [6,12] : state.hours === 'afternoon' ? [12,17] : state.hours === 'evening' ? [17,22] : null;
        const open=c.openHour==null?6:c.openHour, close=c.closeHour==null?22:c.closeHour;
        if (range && Math.max(open, range[0]) >= Math.min(close, range[1])) return false;
        if (state.type && c.type !== state.type) return false;
        if (state.province && c.province !== state.province) return false;
        if (state.ward && c.ward !== state.ward) return false;
        if (state.rating === '4-5' && c.rating < 4) return false;
        if (state.rating === '3-4' && (c.rating < 3 || c.rating >= 4)) return false;
        if (state.price === 'lt100' && c.price >= 100000) return false;
        if (state.price === '100-300' && (c.price < 100000 || c.price > 300000)) return false;
        if (state.price === 'gt300' && c.price <= 300000) return false;
        if (q && !noAccent(c.name + ' ' + c.addr + ' ' + (TYPES[c.type] || c.type)).includes(q)) return false;
        return true;
      });
      if (state.sort === 'price-asc') return res.sort((a, b) => a.price - b.price);
      if (state.sort === 'rating-desc') return res.sort((a, b) => b.rating - a.rating || b.reviews - a.reviews);
      // Phổ biến nhất: giữ sân Tài trợ ở 1–2 vị trí đầu, sau đó xếp theo lượt đánh giá
      return res.sort((a, b) => (b.sponsored ? 1 : 0) - (a.sponsored ? 1 : 0) || b.reviews - a.reviews);
    }

    function cardHTML(c) {
      const courtType = esc(TYPES[c.type] || c.type);
      const source = c.imgs?.[0];
      const image = typeof source === 'string' && (/^https:\/\//i.test(source) || /^data:image\/(?:jpeg|png|webp|gif);base64,/i.test(source)) ? source : '';
      const active = c.status === 'on';
      return `
        <article class="card ${c.sponsored ? 'sponsored' : ''}" data-id="${esc(c.id)}">
          <div class="thumb">
            ${image ? `<img class="court-photo" data-court-image data-type="${esc(c.type)}" src="${esc(image)}" alt="${esc(c.name)}">` : art(c.type)}
            <span class="rate-badge">${icon('ic-star', 'ic-fill')} ${Number(c.rating||0).toFixed(1)} <span>(${Number(c.reviews)||0})</span></span>
            <span class="tag">${icon(TYPE_IC[c.type] || 'ic-sport', 'ic-sm')} ${courtType}</span>
            ${c.sponsored ? `<span class="sponsor-badge">${icon('ic-spark')}Tài trợ</span>` : ''}
            ${active ? '' : '<span class="maintenance-badge">Đang bảo trì</span>'}
          </div>
          <div class="card-body">
            <h3 title="${esc(c.name)}">${esc(c.name)}</h3>
            <div class="loc-row" title="${esc(c.addr)}">
              ${icon('ic-pin', 'ic-sm')}
              <span>${esc(c.addr)}</span>
            </div>
            <div class="amenities">
              ${(c.amenities || []).map(a => `<span class="am-tag">${esc(a)}</span>`).join('')}
            </div>
            <div class="meta"><span>${Number(c.count)||0} sân hoạt động</span><b>${fmt(Number(c.price)||0)}</b></div>
            <div class="slots-lbl">Đặt nhanh khung giờ hôm nay:</div>
            <div class="slots">${(c.slots || []).map(s => `<button type="button" class="slot" data-id="${esc(c.id)}" data-time="${esc(s)}"${active?'':' disabled title="Sân đang bảo trì"'}>${esc(s)}</button>`).join('')}</div>
            <button type="button" class="btn-main" data-id="${esc(c.id)}">Xem lịch & Đặt sân</button>
          </div>
        </article>`;
    }

    function promoBannerHTML() {
      return `
        <div class="mid-banner" role="region" aria-label="Khuyến mãi đặt sân và phụ kiện">
          <div class="mid-banner-left">
            <div class="mid-banner-ic">${icon('ic-gift', 'ic-lg')}</div>
            <div>
              <span class="mid-banner-tag">Ưu đãi tháng này</span>
              <h3>Giảm ngay 20% khi đặt sân giờ thấp điểm & ưu đãi phụ kiện vợt, giày thể thao</h3>
              <p>Áp dụng cho toàn bộ cụm sân đối tác SPORT.COURT tại Hà Nội, TP.HCM và Đà Nẵng.</p>
            </div>
          </div>
          <div class="mid-banner-act">
            <span class="promo-code">SPORT20</span>
            <button type="button" class="btn-banner" data-copy-code="SPORT20">Sao chép mã</button>
          </div>
        </div>`;
    }

    function render() {
      const list = filtered(), pages = Math.max(1, Math.ceil(list.length / PER_PAGE));
      if (state.page > pages) state.page = pages;
      const items = list.slice((state.page - 1) * PER_PAGE, state.page * PER_PAGE);
      $('#info').innerHTML = `Hiển thị <b>${list.length}</b> sân phù hợp · Trang <b>${state.page}/${pages}</b>`;

      if (!items.length) {
        $('#grid').innerHTML = `<div class="empty"><div class="big">${icon('ic-search', 'ic-xl')}</div><b>Không tìm thấy sân phù hợp</b><p class="s6">Hãy thử xóa bớt bộ lọc để xem nhiều sân hơn.</p></div>`;
      } else {
        // Chèn dải banner ngang mỏng đồng bộ giao diện giữa hàng sân 1 (4 sân đầu) và hàng sân 2
        const row1 = items.slice(0, 4).map(cardHTML).join('');
        const row2 = items.slice(4).map(cardHTML).join('');
        $('#grid').innerHTML = row1 + (row2 ? promoBannerHTML() + row2 : '');
      }

      let pg = `<button class="pg" data-p="${state.page - 1}" ${state.page === 1 ? 'disabled' : ''}>‹</button>`;
      for (let i = 1; i <= pages; i++) pg += `<button class="pg ${i === state.page ? 'on' : ''}" data-p="${i}">${i}</button>`;
      pg += `<button class="pg" data-p="${state.page + 1}" ${state.page === pages ? 'disabled' : ''}>›</button>`;
      $('#pagination').innerHTML = list.length ? pg : '';
    }

    function closeDD() { document.querySelectorAll('.dd.open').forEach(d => d.classList.remove('open')); }
    ['type', 'rating', 'price'].forEach(k => {
      const panel = $('#dd-' + k + ' .dd-panel');
      panel.innerHTML = `<button type="button" class="opt" data-v="">Tất cả</button>` + OPTIONS[k].map(o => `<button type="button" class="opt" data-v="${o.v}">${o.t}</button>`).join('');
      panel.addEventListener('click', e => {
        const b = e.target.closest('.opt'); if (!b) return;
        state[k] = b.dataset.v; state.page = 1; syncDD(k); closeDD(); render();
      });
    });
    function syncDD(k) {
      const dd = $('#dd-' + k), cur = OPTIONS[k].find(o => o.v === state[k]);
      dd.querySelector('.lbl').textContent = cur ? cur.t : DEFAULT_LBL[k];
      dd.classList.toggle('active', !!cur);
      dd.querySelectorAll('.opt').forEach(o => o.classList.toggle('sel', o.dataset.v === state[k] && state[k] !== ''));
    }
    document.querySelectorAll('.dd-btn').forEach(b => b.addEventListener('click', e => {
      e.stopPropagation(); const dd = b.parentElement, was = dd.classList.contains('open');
      closeDD(); if (!was) dd.classList.add('open');
    }));
    const selP = $('#selProvince'), selW = $('#selWard');
    Object.keys(LOCATIONS).forEach(p => selP.add(new Option(p, p)));
    function setWardOptions(province, ward = '') {
      selW.replaceChildren();
      if (province && LOCATIONS[province]) {
        selW.disabled = false;
        selW.add(new Option('Tất cả xã/phường', ''));
        LOCATIONS[province].forEach(value => selW.add(new Option(value, value)));
        selW.value = ward;
      } else {
        selW.disabled = true;
        selW.add(new Option('Chọn tỉnh trước', ''));
      }
    }
    function syncArea() {
      const p = [state.ward, state.province].filter(Boolean);
      $('#dd-area .lbl').textContent = p.length ? p.join(', ') : DEFAULT_LBL.area;
      $('#dd-area').classList.toggle('active', p.length > 0);
    }
    selP.addEventListener('change', () => {
      state.province = selP.value; state.ward = ''; state.page = 1;
      setWardOptions(state.province);
      syncArea(); render();
    });
    selW.addEventListener('change', () => { state.ward = selW.value; state.page = 1; syncArea(); render(); if (state.ward) closeDD(); });
    $('#q').addEventListener('input', e => { state.q = e.target.value; state.page = 1; render(); });
    $('#sortBy').addEventListener('change', e => { state.sort = e.target.value; state.page = 1; render(); });

    $('#reset').addEventListener('click', () => {
      const prev = Object.assign({}, state);
      Object.assign(state, { type: '', rating: '', price: '', province: '', ward: '', q: '', hours: '', sort: 'popular', page: 1 });
      $('#filterHour').value = '';
      $('#q').value = ''; $('#sortBy').value = 'popular'; selP.value = ''; setWardOptions('', '');
      ['type', 'rating', 'price'].forEach(syncDD); syncArea(); render();
      toast('Đã xóa tất cả bộ lọc.', () => {
        Object.assign(state, prev); $('#q').value = prev.q; $('#sortBy').value = prev.sort;
        $('#filterHour').value = prev.hours; selP.value = prev.province;
        setWardOptions(prev.province, prev.ward); selW.value = prev.ward; selW.disabled = !prev.province;
        ['type', 'rating', 'price'].forEach(syncDD); syncArea(); render();
      });
    });
    $('#filterHour').addEventListener('change', e => { state.hours = e.target.value; state.page = 1; render(); });
    $('#searchFilters').addEventListener('click', () => {
      try { refreshCourts(); state.q = $('#q').value.trim(); state.page = 1; render(); }
      catch { toast('Không thể đọc dữ liệu sân.'); }
    });
    $('#grid').addEventListener('error', e => {
      const img = e.target.closest('[data-court-image]');
      if (img) img.outerHTML = art(img.dataset.type);
    }, true);
    $('#dtHero').addEventListener('error',e=>{
      const img=e.target.closest('[data-court-image]');
      if(img)img.outerHTML=art(img.dataset.type);
    },true);

    $('#heroBookBtn').addEventListener('click', () => $('#filterSection').scrollIntoView({ behavior: 'smooth' }));
    document.querySelectorAll('[data-quick-cat]').forEach(b => b.addEventListener('click', () => {
      state.type = b.dataset.quickCat; state.page = 1; syncDD('type'); render();
      $('#filterSection').scrollIntoView({ behavior: 'smooth' });
    }));
    $('#pagination').addEventListener('click', e => {
      const b = e.target.closest('.pg'); if (!b || b.disabled) return;
      state.page = +b.dataset.p; render(); $('#filterSection').scrollIntoView({ behavior: 'smooth' });
    });

    /* ============ CHI TIẾT SÂN + LỊCH ============ */
    const PERIODS = { morning: [6, 7, 8, 9, 10, 11], afternoon: [12, 13, 14, 15, 16], evening: [17, 18, 19, 20, 21] };
    const DOW = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
    const slotKey = (cid, date, sub, h) => `${cid}|${date}|${sub}|${h}`;
    const det = { court: null, days: [], day: 0, period: 'evening', sel: new Set() };

    function bookedKeys() { const s = new Set(); SC.getBookings().filter(b => b.status !== 'cancelled').forEach(b => (b.slots || []).forEach(k => s.add(k))); return s; }
    function seeded(k) { let h = 2166136261; for (let i = 0; i < k.length; i++) { h ^= k.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0) % 100; }
    function isBooked(k, store) { return store.has(k); }
    function isPast(date, h) { const n = new Date(); return date === isoDate(n) && h <= n.getHours(); }

    function openDetail(id, preTime) {
      const c = COURTS.find(x => String(x.id) === String(id)); if (!c) return;
      const t = new Date(); t.setHours(0, 0, 0, 0);
      det.court = c; det.days = Array.from({ length: 7 }, (_, i) => { const d = new Date(t); d.setDate(t.getDate() + i); return d; });
      det.day = 0; det.sel = new Set(); det.period = 'evening';
      $('#recurringEnabled').checked = false; $('#recurringWeeks').disabled = true; $('#recurringWeeks').value = '2';
      $('#bkNote').value = ''; $('#bkPromo').value = ''; $('#bkPromoStatus').textContent = ''; $('#bkPromoStatus').className = 'form-msg';
      $('#formBook').querySelectorAll('.bad').forEach(el => el.classList.remove('bad'));
      $('#formBook').querySelectorAll('.err').forEach(el => { el.textContent = ''; });
      if (preTime) {
        const h = parseInt(preTime, 10);
        det.period = h < 12 ? 'morning' : h < 17 ? 'afternoon' : 'evening';
        const date = isoDate(det.days[0]), store = bookedKeys();
        if (!isPast(date, h)) {
          for (let s = 1; s <= c.count; s++) { const k = slotKey(c.id, date, s, h); if (!isBooked(k, store) && !unavailable(c,k)) { det.sel.add(k); break; } }
        }
      }
      $('#dtCrumbName').textContent = c.name; $('#dtName').textContent = c.name;
      $('#dtAddr').innerHTML = `${icon('ic-pin', 'ic-sm')} <span>${esc(c.addr)}</span>`;
      $('#dtRate').innerHTML = `${icon('ic-star', 'ic-sm ic-fill')} ${Number(c.rating || 0).toFixed(1)} (${c.reviews || 0})`;
      $('#dtCount').textContent = c.count + ' sân'; $('#dtPrice').textContent = fmt(c.price);
      $('#dtOpenHours').textContent = `${pad(c.openHour == null ? 6 : c.openHour)}:00 – ${pad(c.closeHour == null ? 22 : c.closeHour)}:00`;
      const heroSource=Array.isArray(c.imgs)?c.imgs[0]:'';
      const heroImage=typeof heroSource==='string'&&(/^https:\/\//i.test(heroSource)||/^data:image\/(?:jpeg|png|webp|gif);base64,/i.test(heroSource));
      $('#dtHero').innerHTML = `${heroImage?`<img class="detail-court-photo" data-court-image data-type="${esc(c.type)}" src="${esc(heroSource)}" alt="${esc(c.name)}">`:art(c.type)}<span class="tag">${icon(TYPE_IC[c.type] || 'ic-sport', 'ic-sm')} ${esc(TYPES[c.type] || c.type)}</span>`;
      const ses = SC.session(), pf = ses ? getProfile(ses) : {};
      $('#bkName').value = ses ? (pf.name || ses.name) : ''; $('#bkPhone').value = pf.phone || ''; $('#bkEmail').value = pf.email || '';
      syncPeriodTabs(); renderDays(); renderSchedule(); renderPicked();
      if (location.hash !== '#view-detail') location.hash = '#view-detail';
      else showView('detail');
    }

    function syncPeriodTabs() {
      document.querySelectorAll('#periodTabs .p-tab').forEach(b => b.classList.toggle('on', b.dataset.p === det.period));
    }
    $('#periodTabs').addEventListener('click', e => {
      const b = e.target.closest('.p-tab'); if (!b) return;
      det.period = b.dataset.p; syncPeriodTabs(); renderSchedule();
    });
    function renderDays() {
      $('#dtDays').innerHTML = det.days.map((d, i) => `<button type="button" class="day ${i === det.day ? 'on' : ''}" data-d="${i}"><small>${i === 0 ? 'Hôm nay' : DOW[d.getDay()]}</small><b>${fmtDM(d)}</b></button>`).join('');
    }
    $('#dtDays').addEventListener('click', e => { const b = e.target.closest('.day'); if (!b) return; det.day = +b.dataset.d; renderDays(); renderSchedule(); });
    $('#recurringEnabled').addEventListener('change', e => { $('#recurringWeeks').disabled = !e.target.checked; });

    function renderSchedule() {
      const c = det.court, date = isoDate(det.days[det.day]), store = bookedKeys(), hrs = PERIODS[det.period].filter(h => h >= (c.openHour == null ? 6 : c.openHour) && h < (c.closeHour == null ? 22 : c.closeHour));
      let html = '<table class="sched"><thead><tr><th class="sc-h">Sân</th>' + hrs.map(h => `<th>${pad(h)}:00</th>`).join('') + '</tr></thead><tbody>';
      for (let s = 1; s <= c.count; s++) {
        html += `<tr><th class="sc-h">Sân ${s}</th>`;
        hrs.forEach(h => {
          const k = slotKey(c.id, date, s, h);
          let cls = 'free', sym = '○', lbl = 'Còn trống';
          if (isPast(date, h)) { cls = 'past'; sym = '–'; lbl = 'Đã qua giờ'; }
          else if (unavailable(c,k)) { cls = 'unavail'; sym = '×'; lbl = 'Không khả dụng'; }
          else if (isBooked(k, store)) { cls = 'booked'; sym = '×'; lbl = 'Đã đặt'; }
          else if (det.sel.has(k)) { cls = 'sel'; sym = '✓'; lbl = 'Đang chọn'; }
          html += `<td><div class="cell ${cls}" role="button" tabindex="0" data-k="${k}" aria-label="Sân ${s} ${pad(h)}:00 ${lbl}">${sym}</div></td>`;
        });
        html += '</tr>';
      }
      $('#dtSched').innerHTML = html + '</tbody></table>';
    }

    function describeKey(k) {
      const [, date, sub, h] = k.split('|'); const [, m, d] = date.split('-');
      return { date, sub: +sub, h: +h, text: `Sân ${sub} · ${d}/${m} · ${pad(+h)}:00–${pad(+h + 1)}:00` };
    }
    function unavailable(c,k) {
      const [,date,,rawHour]=String(k).split('|'),hour=+rawHour;
      const toMin=value=>{const [h,m]=String(value||'').split(':').map(Number);return Number.isFinite(h)&&Number.isFinite(m)?h*60+m:null};
      const slotStart=hour*60,slotEnd=(hour+1)*60;
      return c.status!=='on'||(c.blockedSlots||[]).some(x=>x.date===date&&+x.hour===hour)||
        (c.blocks||[]).some(x=>{
          if(date<x.from||date>x.to)return false;
          if(x.all!==false)return true;
          const blockStart=toMin(x.ft),blockEnd=toMin(x.tt);
          return blockStart!=null&&blockEnd!=null&&slotStart<blockEnd&&slotEnd>blockStart;
        });
    }
    function renderPicked() {
      const keys = [...det.sel].sort(), box = $('#picked');
      if (!keys.length) { box.innerHTML = '<span class="none">Chưa chọn khung giờ. Nhấn ô ○ bên trái để chọn.</span>'; return; }
      const courtTotal=keys.length*det.court.price,drinksTotal=drinkCartTotal(selectedDrinkCart());
      const code=$('#bkPromo').value.trim().toUpperCase(),promo=promoDetails(code,courtTotal+drinksTotal);
      box.innerHTML = '<ul>' + keys.map(k => `<li><span>${describeKey(k).text}</span><button type="button" data-rm="${esc(k)}">✕</button></li>`).join('') + `</ul>
        <div class="total"><span>${keys.length} giờ</span><b>${fmtVnd(courtTotal)}</b></div>
        ${drinksTotal?`<div class="total"><span>Đồ uống kèm</span><b>${fmtVnd(drinksTotal)}</b></div>`:''}
        ${promo?`<div class="total promo-total"><span>${promo.code} · giảm giá</span><b>−${fmtVnd(promo.discount)}</b></div>`:''}
        <div class="total"><span>Tổng tạm tính</span><b>${fmtVnd(courtTotal+drinksTotal-(promo?promo.discount:0))}</b></div>`;
    }
    $('#dtSched').addEventListener('click', e => {
      const el = e.target.closest('.cell'); if (!el) return;
      if (el.classList.contains('booked') || el.classList.contains('past') || el.classList.contains('unavail')) return;
      const k = el.dataset.k;
      const latest = SC.getBookings().filter(b => b.status !== 'cancelled').some(b => (b.slots || []).includes(k));
      if (latest) { toast('Khung giờ vừa được đặt. Vui lòng chọn giờ khác.'); renderSchedule(); return; }
      if (det.sel.has(k)) det.sel.delete(k); else det.sel.add(k);
      renderSchedule(); renderPicked();
    });
    $('#picked').addEventListener('click', e => {
      const b = e.target.closest('[data-rm]'); if (!b) return;
      det.sel.delete(b.dataset.rm); renderSchedule(); renderPicked();
    });
    $('#applyPromo').addEventListener('click', () => {
      const code = $('#bkPromo').value.trim().toUpperCase();
      const amount = [...det.sel].length * (det.court?.price || 0) + drinkCartTotal(selectedDrinkCart());
      const promo = promoDetails(code, amount);
      $('#bkPromoStatus').className = promo ? 'form-msg show ok' : 'form-msg show error';
      $('#bkPromoStatus').textContent = promo ? `${promo.code} đã được áp dụng, giảm ${fmtVnd(promo.discount)}.` : 'Mã không hợp lệ. Chỉ áp dụng SPORT10 hoặc SPORT20.';
      renderPicked();
    });
    $('#grid').addEventListener('click', e => {
      const s = e.target.closest('.slot'); if (s) { openDetail(s.dataset.id, s.dataset.time); return; }
      const c = e.target.closest('.card'); if (c) openDetail(c.dataset.id);
    });

    /* THANH TOÁN */
    let pendingPay = null;
    $('#formBook').addEventListener('submit', e => {
      e.preventDefault();
      const name = $('#bkName').value.trim(), phone = $('#bkPhone').value.replace(/\s+/g, ''), email = $('#bkEmail').value.trim();
      let ok = true;
      if (!name) { setError($('#bkName'), 'Vui lòng nhập họ tên'); ok = false; }
      else if (name.length < 2) { setError($('#bkName'), 'Họ tên cần ít nhất 2 ký tự'); ok = false; } else setError($('#bkName'), '');
      if (!phone) { setError($('#bkPhone'), 'Vui lòng nhập số điện thoại'); ok = false; }
      else if (!PHONE_RE.test(phone)) { setError($('#bkPhone'), 'Số điện thoại không hợp lệ'); ok = false; } else setError($('#bkPhone'), '');
      if (!email) { setError($('#bkEmail'), 'Vui lòng nhập email'); ok = false; }
      else if (!EMAIL_RE.test(email)) { setError($('#bkEmail'), 'Email không hợp lệ'); ok = false; } else setError($('#bkEmail'), '');
      if (!det.sel.size) { toast('Vui lòng chọn ít nhất 1 khung giờ (ô ○).'); ok = false; }
      if (det.court.status !== 'on') { toast('Sân hiện không hoạt động.'); ok = false; }
      if (!ok) return;
      const proceed = () => {
        const c = det.court, o = c, selected = [...det.sel].sort();
        const recurringWeeks = $('#recurringEnabled').checked ? +$('#recurringWeeks').value : null;
        const keys = selected.flatMap(key => {
          if (!recurringWeeks) return [key];
          const [courtId,date,sub,hour] = key.split('|');
          return Array.from({ length:recurringWeeks }, (_, week) => {
            const day = new Date(`${date}T00:00:00`);
            day.setDate(day.getDate() + week * 7);
            return slotKey(courtId, isoDate(day), sub, hour);
          });
        });
        const latest = SC.getBookings().filter(b => b.status !== 'cancelled');
        const bookedKeys = new Set(latest.flatMap(b => Array.isArray(b.slots) ? b.slots : []));
        const conflict = keys.map(key => {
          const [, date, , rawHour] = key.split('|'), hour = +rawHour;
          if (isPast(date, hour)) return { key, reason: 'đã qua giờ' };
          if (c.status !== 'on' || unavailable(c, key)) return { key, reason: 'đang bảo trì hoặc bị chặn' };
          if (bookedKeys.has(key)) return { key, reason: 'đã được đặt' };
          return null;
        }).find(Boolean);
        if (conflict) {
          toast(`${describeKey(conflict.key).text} ${conflict.reason}. Vui lòng chọn giờ khác.`);
          det.sel.clear(); renderSchedule(); renderPicked(); return;
        }
        const drinksSelected=selectedDrinkCart();
        const drinksTotal=drinkCartTotal(drinksSelected);
        const subtotal=keys.length*c.price+drinksTotal;
        const promoCode=$('#bkPromo').value.trim().toUpperCase();
        const promo=promoCode?promoDetails(promoCode,subtotal):null;
        if(promoCode&&!promo){
          $('#bkPromoStatus').className='form-msg show error';$('#bkPromoStatus').textContent='Mã giảm giá không hợp lệ. Chỉ áp dụng SPORT10 hoặc SPORT20.';
          return;
        }
        const discount=promo?promo.discount:0,total=subtotal-discount;
        const note=$('#bkNote').value.trim();
        const code = 'SC' + Date.now().toString(36).toUpperCase().slice(-6);
        pendingPay = { code, name, phone, email, note, keys, total, subtotal, drinks:drinksSelected, promoCode:promo?promo.code:'', discount,
          recurring:recurringWeeks ? { weeks:recurringWeeks } : null, owner: o };
        $('#payAvt').textContent = o.name.split(' ').pop()[0];
        $('#payOwner').textContent = o.name;
        $('#payCourt').textContent = c.name; $('#payBank').textContent = o.bank;
        $('#payAcc').textContent = o.acc; $('#payNote').textContent = 'SPORTCOURT ' + code;
        $('#payDrinks').textContent = drinksSelected.length ? `${drinksSelected.reduce((sum,item)=>sum+item.qty,0)} món · ${fmtVnd(drinksTotal)}` : 'Không có';
        $('#payDiscount').textContent = promo ? `${promo.code} · −${fmtVnd(discount)}` : 'Không áp dụng';
        $('#payAmount').textContent = fmtVnd(total);
        $('#payMethodVietqr').checked = true;
        $('#payQr').src = `https://img.vietqr.io/image/${o.bankCode}-${o.acc}-compact2.png?amount=${total}&addInfo=${encodeURIComponent('SPORTCOURT ' + code)}`;
        $('#payQr').hidden = $('#payMethodOnsite').checked;
        $('#mdPay').hidden = false;
      };
      if (!safeGet(SESSION_KEY)) openAuth('login', proceed); else proceed();
    });
    document.querySelectorAll('[name="payMethod"]').forEach(r => r.addEventListener('change', () => {
      const selected = document.querySelector('[name="payMethod"]:checked');
      if (selected.value === 'Ví MoMo') {
        toast('Phương thức thanh toán không khả dụng');
        $('#payMethodVietqr').checked = true;
        $('#payQr').hidden = false;
        return;
      }
      $('#payQr').hidden = selected.id === 'payMethodOnsite';
    }));

    $('#payDone').addEventListener('click', () => {
      if (!pendingPay) return;
      const c = det.court, all = SC.getBookings();
      const bookedKeys = new Set(all.filter(b => b.status !== 'cancelled').flatMap(b => Array.isArray(b.slots) ? b.slots : []));
      const conflict = pendingPay.keys.find(key => {
        const [, date, , rawHour] = key.split('|'), hour = +rawHour;
        return isPast(date, hour) || unavailable(c, key) || bookedKeys.has(key);
      });
      if (conflict) {
        pendingPay = null; det.sel.clear(); closeModals(); renderSchedule(); renderPicked();
        toast(`${describeKey(conflict).text} vừa không còn khả dụng. Chọn lại khung giờ.`);
        return;
      }
      const session = SC.session(), profiles = safeGet(PROFILE_KEY) || {};
      profiles[session.id] = { ...(profiles[session.id] || {}), name:pendingPay.name, phone:pendingPay.phone, email:pendingPay.email };
      if (!SC.write(PROFILE_KEY, profiles)) { toast('Không thể lưu thông tin liên hệ. Vui lòng thử lại.'); return; }
      all.push({
        code: pendingPay.code, courtId: c.id, courtName: c.name,
        slots: pendingPay.keys, total: pendingPay.total, recurring:pendingPay.recurring,
        user: SC.session().id, createdAt: new Date().toISOString(), note:pendingPay.note,
        drinks:pendingPay.drinks, promoCode:pendingPay.promoCode, discount:pendingPay.discount,
        payMethod: document.querySelector('[name="payMethod"]:checked').value, status: 'confirmed', review: null
      });
      if (!SC.saveBookings(all)) { toast('Không thể lưu đơn đặt sân. Vui lòng thử lại.'); return; }
      const cartCleared=saveDrinkCart(SC.session().id,[]);
      $('#bkNote').value='';
      det.sel = new Set(); pendingPay = null; closeModals(); refreshCart();
      toast(cartCleared?'Đặt sân thành công!':'Đặt sân thành công nhưng chưa thể xóa giỏ đồ uống đã lưu.'); showMy('booked');
    });

    /* HỒ SƠ, LỊCH SỬ, HỦY SÂN, ĐÁNH GIÁ */
    function getProfile(ses) {
      const all = safeGet(PROFILE_KEY) || {}, p = all[ses.id] || {};
      return { name:p.name || ses.name, phone: p.phone || (PHONE_RE.test(ses.id) ? ses.id : ''), email: p.email || (EMAIL_RE.test(ses.id) ? ses.id : ''), bank: p.bank || '', acc: p.acc || '' };
    }
    function myBookings() { const ses = SC.session(); return ses ? SC.getBookings().filter(b => b.user === ses.id) : []; }
    function bkEnd(b) { return SC.bookingEnd(b); }
    function refreshCart() { $('#cartCount').textContent = myBookings().filter(b => b.status === 'confirmed' && !SC.isBookingPast(b)).reduce((n, b) => n + b.slots.length, 0); }
    function openOrderDetail(code) {
      const b = myBookings().find(x => x.code === code);
      if (!b) { toast('Không tìm thấy đơn hoặc bạn không phải chủ đơn.'); return; }
      const c = COURTS.find(x => x.id === b.courtId), past = SC.isBookingPast(b);
      const status = b.status === 'cancelled' ? 'Đã hủy' : past ? 'Hoàn thành' : 'Đã đặt';
      $('#orderDetailBody').innerHTML = `<div class="pay-rows">
        <div class="pay-row"><span>Mã đơn</span><b>${esc(b.code)}</b></div>
        <div class="pay-row"><span>Sân</span><b>${esc(c ? c.name : b.courtName)}${c ? ' · ' + esc(c.addr) : ''}</b></div>
        <div class="pay-row"><span>Khung giờ</span><b>${(b.slots || []).map(k => esc(describeKey(k).text)).join('<br>')}</b></div>
        <div class="pay-row"><span>Thanh toán</span><b>${esc(b.payMethod || 'Chưa cập nhật')}</b></div>
        <div class="pay-row"><span>Liên hệ</span><b>${esc(getProfile(SC.session()).name)} · ${esc(getProfile(SC.session()).phone)} · ${esc(getProfile(SC.session()).email)}</b></div>
        <div class="pay-row"><span>Ghi chú</span><b>${esc(b.note || '—')}</b></div>
        <div class="pay-row"><span>Đồ uống</span><b>${(b.drinks || []).map(item => `${esc(item.name)} × ${Number(item.qty)||0}`).join(', ') || 'Không có'}</b></div>
        <div class="pay-row"><span>Mã ưu đãi</span><b>${esc(b.promoCode || '—')}</b></div>
        <div class="pay-row"><span>Giảm giá</span><b>${fmtVnd(Number(b.discount)||0)}</b></div>
        <div class="pay-row"><span>Trạng thái</span><b>${status}</b></div>
        <div class="pay-row total"><span>Tổng tiền</span><b>${fmtVnd(b.total)}</b></div></div>`;
      const actions = $('#orderDetailActions'); actions.innerHTML = '';
      if (b.status === 'confirmed' && !past) actions.insertAdjacentHTML('beforeend', `<button type="button" class="btn-danger" data-cancel="${esc(b.code)}">Hủy sân</button>`);
      if (past && b.status === 'confirmed' && !b.review) actions.insertAdjacentHTML('beforeend', `<button type="button" class="btn-primary" data-rate="${esc(b.code)}">Đánh giá</button>`);
      if (c && c.status === 'on') actions.insertAdjacentHTML('beforeend', `<button type="button" class="btn-primary" data-rebook="${esc(b.code)}">Đặt lại</button>`);
      $('#mdOrderDetail').hidden = false;
    }

    let myMode = 'booked';
    function renderMy(mode) {
      myMode = mode; showView('my');
      $$('#orderTabs button').forEach(button=>button.classList.toggle('active',button.dataset.orderTab===mode));
      const list = myBookings(), box = $('#myList');
      if (mode === 'booked') {
        $('#myTitle').textContent = 'Sân đã đặt sắp tới'; $('#mySub').textContent = 'Quản lý lịch chơi sắp diễn ra';
        const items = list.filter(b => b.status === 'confirmed' && !SC.isBookingPast(b));
        $('#myInfo').innerHTML = `<b>${items.length}</b> lượt đặt sắp tới`;
        box.innerHTML = items.length ? '<div class="bk-list">' + items.map(b => {
          const c = COURTS.find(x => x.id === b.courtId), courtName = c ? c.name : b.courtName;
          const profile=getProfile(SC.session());
          return `<article class="bk-item"><div class="thumb">${c ? art(c.type) : ''}</div><div class="bk-body"><div class="bk-top"><div><h3>${esc(courtName)}</h3><small class="s2">Mã: <b>${esc(b.code)}</b></small></div><button type="button" class="btn-cancel" data-cancel="${esc(b.code)}">${icon('ic-x', 'ic-sm')}Hủy sân</button></div><ul class="bk-slots">${b.slots.map(k => `<li>${describeKey(k).text}</li>`).join('')}</ul><div class="bk-foot"><span>${icon('ic-user', 'ic-sm')} ${esc(profile.name)} · ${icon('ic-phone', 'ic-sm')} ${esc(profile.phone)}</span><span>Tổng: <b>${fmtVnd(b.total)}</b></span><button type="button" class="btn-ghost" data-order="${esc(b.code)}">Xem chi tiết</button></div></div></article>`;
        }).join('') + '</div>' : `<div class="empty"><div class="big">${icon('ic-clipboard', 'ic-xl')}</div><b>Bạn chưa có lịch đặt sân nào sắp tới</b></div>`;
      } else {
        $('#myTitle').textContent = 'Lịch sử đặt sân'; $('#mySub').textContent = 'Các sân đã chơi xong và lượt đặt đã hủy';
        const past = list.filter(b => b.status === 'cancelled' || SC.isBookingPast(b)).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
        $('#myInfo').innerHTML = `<b>${past.length}</b> lượt đã hoàn thành`;
        box.innerHTML = past.length ? '<div class="grid">' + past.map(b => {
          const c = COURTS.find(x => x.id === b.courtId), finished = b.status === 'confirmed' && SC.isBookingPast(b);
          const courtName = c ? c.name : b.courtName;
          const canRebook = !!c && c.status === 'on';
          const rebookTitle = c ? 'Sân đang bảo trì / ngừng hoạt động' : 'Sân không còn tồn tại';
          return `<article class="card static"><div class="thumb">${c ? art(c.type) : ''}</div><div class="card-body"><h3>${esc(courtName)}</h3><div class="loc-row"><b>Mã: ${esc(b.code)}</b> · ${b.slots.map(k => describeKey(k).text).join(', ')}</div><div class="loc-row">Tổng: <b>${fmtVnd(b.total)}</b> · <span class="pill ${b.status === 'cancelled' ? 'gray' : 'green'}">${b.status === 'cancelled' ? 'Đã hủy' : 'Hoàn thành'}</span></div><div class="card-actions"><button type="button" class="btn-ghost" data-order="${esc(b.code)}">Xem chi tiết</button>${finished && !b.review ? `<button type="button" class="btn-rate" data-rate="${esc(b.code)}">${icon('ic-star', 'ic-sm')}Đánh giá</button>` : ''}<button type="button" class="btn-main" data-rebook="${esc(b.code)}"${canRebook ? '' : ` disabled title="${esc(rebookTitle)}"`}>Đặt lại</button></div></div></article>`;
        }).join('') + '</div>' : `<div class="empty"><div class="big">${icon('ic-history', 'ic-xl')}</div><b>Chưa có lịch sử đặt sân</b></div>`;
      }
    }
    function showMy(mode) {
      if (!SC.session()) { openAuth('login', () => showMy(mode)); return; }
      myMode = mode;
      if (location.hash !== '#view-orders') location.hash = '#view-orders';
      else renderMy(mode);
    }

    let cancelCode = null;
    $('#myList').addEventListener('click', e => {
      const x = e.target.closest('[data-cancel]');
      if (x) {
        cancelCode = x.dataset.cancel;
        const b = myBookings().find(k => k.code === cancelCode), pf = getProfile(SC.session());
        if (!b || b.status !== 'confirmed' || SC.isBookingPast(b)) { toast('Không tìm thấy đơn hoặc đơn không thể hủy.'); return; }
        $('#cancelTxt').textContent = `${b.courtName} (${b.slots.length} giờ) — Mã ${b.code}`;
        $('#cancelBank').textContent = pf.bank || 'Chưa cập nhật'; $('#cancelAcc').textContent = pf.acc || 'Chưa cập nhật';
        $('#cancelRefund').textContent = fmtVnd(Math.round(b.total * 0.5));
        $('#cancelNoBank').hidden = !!(pf.bank && pf.acc);
        $('#mdCancel').hidden = false; return;
      }
      const od = e.target.closest('[data-order]');
      if (od) { openOrderDetail(od.dataset.order); return; }
      const r = e.target.closest('[data-rate]');
      if (r) { const b = myBookings().find(x => x.code === r.dataset.rate); if (!b || !SC.isBookingPast(b) || b.review) { toast('Đơn không đủ điều kiện đánh giá.'); return; } rvCode = b.code; rvStars = 0; paintStars(); $('#rvName').textContent = b.courtName; $('#rvComment').value = ''; $('#msgReview').textContent = ''; $('#mdReview').hidden = false; return; }
      const rb = e.target.closest('[data-rebook]');
      if (rb) {
        const b = myBookings().find(x => x.code === rb.dataset.rebook), c = b && COURTS.find(x => x.id === b.courtId);
        if (!b) { toast('Không tìm thấy đơn đặt sân.'); return; }
        if (!c || c.status !== 'on') { toast('Sân hiện không còn hoạt động'); return; }
        const profile=getProfile(SC.session());
        openDetail(c.id); $('#bkName').value = profile.name; $('#bkPhone').value = profile.phone; $('#bkEmail').value = profile.email; return;
      }
    });
    $('#orderDetailActions').addEventListener('click', e => {
      const cancel = e.target.closest('[data-cancel]');
      if (cancel) {
        $('#mdOrderDetail').hidden = true;
        cancelCode = cancel.dataset.cancel;
        const b = myBookings().find(x => x.code === cancelCode), pf = getProfile(SC.session());
        if (!b || b.status !== 'confirmed' || SC.isBookingPast(b)) { toast('Đơn không thể hủy.'); return; }
        $('#cancelTxt').textContent = `${b.courtName} (${b.slots.length} giờ) — Mã ${b.code}`;
        $('#cancelBank').textContent = pf.bank || 'Chưa cập nhật'; $('#cancelAcc').textContent = pf.acc || 'Chưa cập nhật';
        $('#cancelRefund').textContent = fmtVnd(Math.round(b.total * 0.5));
        $('#cancelNoBank').hidden = !!(pf.bank && pf.acc); $('#mdCancel').hidden = false; return;
      }
      const rate = e.target.closest('[data-rate]');
      if (rate) {
        $('#mdOrderDetail').hidden = true;
        const b = myBookings().find(x => x.code === rate.dataset.rate);
        if (!b || !SC.isBookingPast(b) || b.review) { toast('Đơn không đủ điều kiện đánh giá.'); return; }
        rvCode = b.code; rvStars = 0; paintStars(); $('#rvName').textContent = b.courtName;
        $('#rvComment').value = ''; $('#msgReview').textContent = ''; $('#mdReview').hidden = false; return;
      }
      const rebook = e.target.closest('[data-rebook]');
      if (rebook) {
        $('#mdOrderDetail').hidden = true;
        const b = myBookings().find(x => x.code === rebook.dataset.rebook), c = b && COURTS.find(x => x.id === b.courtId);
        if (!b) { toast('Không tìm thấy đơn đặt sân.'); return; }
        if (!c || c.status !== 'on') { toast('Sân hiện không còn hoạt động'); return; }
        const profile=getProfile(SC.session());
        openDetail(c.id); $('#bkName').value = profile.name; $('#bkPhone').value = profile.phone; $('#bkEmail').value = profile.email;
      }
    });
    $('#cancelYes').addEventListener('click', () => {
      const pf = getProfile(SC.session());
      if (!pf.bank || !pf.acc) { $('#cancelNoBank').hidden = false; return; }
      const all = SC.getBookings(), b = all.find(x => x.code === cancelCode && x.user === SC.session().id);
      if (!b || b.status !== 'confirmed' || SC.isBookingPast(b)) { toast('Đơn không còn đủ điều kiện hủy.'); return; }
      b.status = 'cancelled';
      if (!SC.saveBookings(all)) { toast('Không thể lưu trạng thái hủy.'); return; }
      closeModals(); refreshCart(); showMy('booked'); toast('Đã hủy đặt sân và hoàn 50% tiền.');
    });
    $('#cancelToProfile').addEventListener('click', e => { e.preventDefault(); closeModals(); openProfile(); });

    let rvCode = null, rvStars = 0;
    function paintStars() { document.querySelectorAll('#rvStars .star').forEach(s => s.classList.toggle('on', +s.dataset.s <= rvStars)); }
    $('#rvStars').addEventListener('click', e => { const s = e.target.closest('.star'); if (s) { rvStars = +s.dataset.s; paintStars(); } });
    $('#formReview').addEventListener('submit', e => {
      e.preventDefault();
      const all = SC.getBookings(), b = all.find(x => x.code === rvCode && x.user === SC.session()?.id);
      const comment = $('#rvComment').value.trim();
      if (!b || !SC.isBookingPast(b) || b.review) { $('#msgReview').className = 'form-msg show error'; $('#msgReview').textContent = 'Đơn không đủ điều kiện đánh giá.'; return; }
      if (rvStars < 1 || comment.length < 5) { $('#msgReview').className = 'form-msg show error'; $('#msgReview').textContent = 'Chọn ít nhất 1 sao và nhập nhận xét từ 5 ký tự.'; return; }
      b.review = { stars:rvStars, comment, createdAt:new Date().toISOString() };
      if (!SC.saveBookings(all)) { $('#msgReview').className = 'form-msg show error'; $('#msgReview').textContent = 'Không thể lưu đánh giá.'; return; }
      const court = COURTS.find(x => x.id === b.courtId);
      if (court) {
        const reviewed = all.filter(x => x.courtId === court.id && x.review).map(x => x.review.stars);
        court.reviews = (court.n0 || 0) + reviewed.length;
        court.rating = ((court.r0 || 0) * (court.n0 || 0) + reviewed.reduce((a, n) => a + n, 0)) / Math.max(1, court.reviews);
        if(!SC.saveCourts(COURTS))toast('Đã lưu đánh giá nhưng không thể cập nhật điểm tổng hợp của sân.');
      }
      closeModals(); showMy('history'); toast('Cảm ơn bạn đã gửi đánh giá!');
    });

    function openProfile() {
      const ses = SC.session();
      if (!ses) { openAuth('login', openProfile); return; }
      const p = getProfile(ses);
      $('#pfName').value = p.name; $('#pfPhone').value = p.phone; $('#pfEmail').value = p.email;
      $('#pfBank').value = p.bank; $('#pfAcc').value = p.acc;
      $('#pfViewName').textContent = ses.name; $('#pfViewPhone').textContent = p.phone || 'Chưa cập nhật';
      $('#pfViewEmail').textContent = p.email || 'Chưa cập nhật'; $('#pfViewBank').textContent = p.bank || 'Chưa cập nhật';
      $('#pfViewAcc').textContent = p.acc || 'Chưa cập nhật';
      $('#pfPreview').hidden = false; $('#formProfile').hidden = true; $('#mdProfile').hidden = false;
    }
    $('#profileEdit').addEventListener('click', () => { $('#pfPreview').hidden = true; $('#formProfile').hidden = false; });
    $('#formProfile').addEventListener('submit', e => {
      e.preventDefault();
      const ses = SC.session(), all = safeGet(PROFILE_KEY) || {};
      if (!ses) { toast('Vui lòng đăng nhập để cập nhật hồ sơ.'); return; }
      const name=$('#pfName').value.trim(), phone=$('#pfPhone').value.replace(/\s+/g,''), email=$('#pfEmail').value.trim();
      const bank=$('#pfBank').value.trim(), acc=$('#pfAcc').value.trim();
      let ok=true;
      if (name.length < 2) { setError($('#pfName'),'Họ tên cần ít nhất 2 ký tự'); ok=false; } else setError($('#pfName'),'');
      if (!PHONE_RE.test(phone)) { setError($('#pfPhone'),'Số điện thoại không hợp lệ'); ok=false; } else setError($('#pfPhone'),'');
      if (!EMAIL_RE.test(email)) { setError($('#pfEmail'),'Email không hợp lệ'); ok=false; } else setError($('#pfEmail'),'');
      if (acc && !/^\d{6,19}$/.test(acc)) { setError($('#pfAcc'),'STK phải gồm 6–19 chữ số'); ok=false; } else setError($('#pfAcc'),'');
      if (acc && !bank) { setError($('#pfBank'),'Vui lòng nhập tên ngân hàng khi có STK'); ok=false; } else if (bank || !acc) setError($('#pfBank'),'');
      if (!ok) return;
      all[ses.id] = { name, phone, email, bank, acc };
      if (!SC.write(PROFILE_KEY, all)) { toast('Không thể lưu hồ sơ.'); return; }
      const sessionValue = safeGet(SESSION_KEY); sessionValue.name = name;
      if (!SC.write(SESSION_KEY, sessionValue)) { toast('Không thể cập nhật phiên đăng nhập.'); return; }
      const users=getUsers(),account=users.find(user=>user.id===ses.id);
      if(account){account.name=name;if(!SC.write(USERS_KEY,users)){toast('Không thể cập nhật tên tài khoản.');return}}
      closeModals(); syncAuthUI(); renderAccount(); toast('Cập nhật thông tin thành công');
    });

    function closeUserMenus() {
      document.querySelectorAll('.user-menu.open').forEach(m => {
        m.classList.remove('open'); m.querySelector('.user-panel').hidden = true;
        m.querySelector('.user-btn, .cart-btn')?.setAttribute('aria-expanded', 'false');
      });
    }
    function closeMenus() {
      closeUserMenus();
      document.querySelectorAll('.customer-links[open]').forEach(menu => {
        menu.open = false; menu.querySelector('summary')?.setAttribute('aria-expanded', 'false');
      });
    }
    function openPasswordForm(){
      const form=$('#formPassword');
      form.reset();
      form.querySelectorAll('input').forEach(input=>setError(input,''));
      $('#mdPassword').hidden=false;
    }
    document.querySelectorAll('.customer-links').forEach(menu=>menu.addEventListener('toggle',()=>{
      menu.querySelector('summary')?.setAttribute('aria-expanded',String(menu.open));
    }));
    async function copyText(value) {
      try {
        if (navigator.clipboard?.writeText) { await navigator.clipboard.writeText(value); return true; }
      } catch {}
      const field=document.createElement('textarea');
      field.value=value;field.setAttribute('readonly','');field.style.position='fixed';field.style.opacity='0';
      document.body.appendChild(field);field.select();
      let copied=false;
      try { copied=document.execCommand('copy'); } catch {}
      field.remove();
      return copied;
    }
    function closeModals() { document.querySelectorAll('.modal').forEach(m => m.hidden = true); }
    document.addEventListener('click', e => {
      if (!e.target.closest('.dd')) closeDD();
      const openBtn = e.target.closest('[data-open-court]');
      if (openBtn) { openDetail(openBtn.dataset.openCourt); return; }
      const copyCodeBtn = e.target.closest('[data-copy-code]');
      if (copyCodeBtn) {
        copyText(copyCodeBtn.dataset.copyCode).then(copied=>toast(copied?'Đã sao chép mã ưu đãi ' + copyCodeBtn.dataset.copyCode + '!':'Không thể sao chép mã trên thiết bị này.'));
        return;
      }
      const btn = e.target.closest('.user-btn, .cart-btn');
      if (btn) {
        const m = btn.closest('.user-menu'), was = m.classList.contains('open'); closeUserMenus();
        if (!was) { m.classList.add('open'); m.querySelector('.user-panel').hidden = false; btn.setAttribute('aria-expanded','true'); }
        return;
      }
      const it = e.target.closest('[data-um]');
      if (it) {
        closeUserMenus();
        if (it.dataset.um === 'profile') customerView('account');
        else if (it.dataset.um === 'password') { customerView('account');$('#accountTabs [data-account-tab="password"]').click();openPasswordForm(); }
        else if (it.dataset.um === 'booked' || it.dataset.um === 'history') showMy(it.dataset.um);
        else SC.logout();
        return;
      }
      if (!e.target.closest('.user-menu')) closeUserMenus();
      if (!e.target.closest('.customer-links')) closeMenus();
      if (e.target.classList.contains('modal') || e.target.closest('[data-close]')) closeModals();
    });
    document.querySelectorAll('[data-copy]').forEach(b => b.addEventListener('click', () => {
      copyText(document.getElementById(b.dataset.copy).textContent).then(copied=>toast(copied?'Đã sao chép!':'Không thể sao chép trên thiết bị này.'));
    }));
    document.addEventListener('keydown',e=>{
      if(e.key==='Escape'){closeDD();closeMenus();closeModals()}
    });

    $('#formPassword').addEventListener('submit', e => {
      e.preventDefault();
      const ses = safeGet(SESSION_KEY), users = getUsers(), u = users.find(x => x.id === ses.id);
      const old = $('#pwOld'), nw = $('#pwNew'), again = $('#pwNew2');
      [old, nw, again].forEach(i => setError(i, ''));
      if (SC.isDemo(ses.id)) { setError(old, 'Tài khoản demo không đổi được mật khẩu.'); return; }
      if (!u || u.pw !== old.value) { setError(old, 'Mật khẩu hiện tại không đúng.'); return; }
      if (nw.value.length < 6) { setError(nw, 'Mật khẩu mới cần tối thiểu 6 ký tự.'); return; }
      if (nw.value !== again.value) { setError(again, 'Mật khẩu nhập lại không khớp.'); return; }
      u.pw = nw.value;
      if(!safeSet(USERS_KEY,users)){setError(nw,'Không thể lưu mật khẩu mới. Vui lòng thử lại.');return}
      e.target.reset(); closeModals(); toast('Đã đổi mật khẩu.');
    });

    let editingPost=null;
    const teamKey='sc_teams';
    const starterTeams=[
      {id:'team-1',name:'Pickleball Mỹ Đình',sport:'Pickleball',area:'Hà Nội',members:5,memberIds:[]},
      {id:'team-2',name:'Cầu lông cuối tuần',sport:'Cầu lông',area:'TP. Hồ Chí Minh',members:8,memberIds:[]},
      {id:'team-3',name:'Đội bóng giao lưu',sport:'Bóng đá',area:'Đà Nẵng',members:11,memberIds:[]}
    ];
    function teams(){
      let list=SC.read(teamKey);
      if(!Array.isArray(list)){list=starterTeams;SC.write(teamKey,list)}
      return list;
    }
    function renderCustomerView(view){
      showView(view);
      if(view==='account')renderAccount();
      if(view==='news')renderNews();
      if(view==='community')renderCommunity();
      if(view==='posts')renderMyPosts();
      if(view==='notifs')renderCustomerNotifs();
      if(view==='bug')renderCustomerBugs();
      if(view==='drinks')renderDrinks();
      if(view==='wheel')renderWheel();
    }
    function customerView(view){
      if(!SC.session()){openAuth('login',()=>customerView(view));return}
      const target='#view-'+view;
      if(location.hash!==target)location.hash=target;
      else renderCustomerView(view);
    }
    function dateLabel(value){return value?new Date(value).toLocaleString('vi-VN'):'—'}
    function postCard(post,actions){
      return `<article class="community-card"><span class="pill">${post.kind==='news'?'Tin tức':'Cộng đồng'}</span><h3>${esc(post.title)}</h3><p>${esc(post.content)}</p><small>${esc(post.authorName||'SPORT.COURT')} · ${dateLabel(post.createdAt)}</small><div class="card-actions"><button type="button" class="btn-ghost" data-read-post="${esc(post.id)}">Đọc</button>${actions||''}</div></article>`;
    }
    function readPost(post){
      $('#readerTitle').textContent=post.title;
      $('#readerMeta').textContent=`${post.authorName||'SPORT.COURT'} · ${dateLabel(post.createdAt)}`;
      $('#readerContent').textContent=post.content;
      $('#postReader').hidden=false;
    }
    function renderNews(){
      const q=noAccent($('#newsSearch').value.trim());
      const list=SC.getPosts().filter(p=>p.kind==='news'&&noAccent(p.title+' '+p.content).includes(q));
      $('#newsList').innerHTML=list.map(p=>postCard(p)).join('')||'<p class="s5">Chưa có tin phù hợp.</p>';
    }
    function renderCommunity(){
      $('#communityList').innerHTML=SC.getPosts().filter(p=>p.kind==='community').map(p=>postCard(p)).join('')||'<p class="s5">Chưa có bài cộng đồng.</p>';
      const me=SC.session().id;
      $('#communityTeams').innerHTML=teams().map(t=>{
        t.memberIds=Array.isArray(t.memberIds)?t.memberIds:[];
        const joined=t.memberIds.includes(me);
        return `<article class="community-card"><h3>${esc(t.name)}</h3><p>${esc(t.sport)} · ${esc(t.area)} · ${Number(t.members)||0} thành viên</p><button class="btn-primary" type="button" data-join-team="${esc(t.id)}" ${joined?'disabled':''}>${joined?'Đã tham gia':'Tham gia'}</button></article>`;
      }).join('');
    }
    function renderMyPosts(){
      const me=SC.session().id;
      const mine=SC.getPosts().filter(p=>p.authorId===me);
      $('#myPosts').innerHTML=mine.map(p=>postCard(p,`<button type="button" class="btn-ghost" data-edit-post="${esc(p.id)}">Sửa</button><button type="button" class="btn-danger" data-delete-post="${esc(p.id)}">Xóa</button>`)).join('')||'<p class="s5">Bạn chưa có bài đăng.</p>';
    }
    function renderCustomerNotifs(){
      const me=SC.session().id;
      const list=SC.getNotifs().filter(n=>n.role==='all'||n.role==='customer');
      $('#notifList').innerHTML=list.map(n=>{
        const read=Array.isArray(n.readBy)&&n.readBy.includes(me);
        return `<article class="community-card ${read?'is-read':'is-unread'}"><h3>${esc(n.title)}</h3><p>${esc(n.content)}</p><small>${dateLabel(n.date)} · ${read?'Đã đọc':'Chưa đọc'}</small></article>`;
      }).join('')||'<p class="s5">Chưa có thông báo.</p>';
    }
    function renderCustomerBugs(){
      const me=SC.session().id;
      const list=SC.getTickets().filter(t=>t.type==='bug'&&t.authorId===me);
      $('#bugList').innerHTML=list.map(t=>`<article class="community-card"><h3>${esc(t.title)}</h3><p>${esc(t.content)}</p><small>${dateLabel(t.createdAt)} · ${t.status==='done'?'Đã xử lý':'Mới'}</small></article>`).join('');
    }
    function renderAccount(){
      const ses=SC.session(),profile=getProfile(ses);
      $('#accountProfile').innerHTML=`<div class="account-preview"><p><small>Họ tên</small><b>${esc(profile.name)}</b></p><p><small>Email</small><b>${esc(profile.email||'Chưa cập nhật')}</b></p><p><small>Số điện thoại</small><b>${esc(profile.phone||'Chưa cập nhật')}</b></p><p><small>Ngân hàng</small><b>${esc(profile.bank||'Chưa cập nhật')}</b></p><p><small>Số tài khoản</small><b>${esc(profile.acc||'Chưa cập nhật')}</b></p></div>`;
      const mine=teams().filter(t=>t.ownerId===ses.id||(t.memberIds||[]).includes(ses.id));
      $('#myTeams').innerHTML=mine.map(t=>`<article class="community-card"><h3>${esc(t.name)}</h3><p>${esc(t.sport)} · ${esc(t.area)} · ${Number(t.members)||0} thành viên</p></article>`).join('')||'<p class="s5">Bạn chưa tạo hoặc tham gia đội nào.</p>';
    }
    const drinks=[
      ['Nước suối',10000],['Revive',15000],['Trà chanh',18000],
      ['Nước tăng lực',20000],['Nước điện giải',22000],['Nước ép trái cây',25000]
    ];
    const DRINK_CARTS_KEY='sc_drink_carts';
    function selectedDrinkCart(){
      const session=SC.session(),stored=SC.read(DRINK_CARTS_KEY);
      if(!session||!stored||typeof stored!=='object'||Array.isArray(stored)||!Array.isArray(stored[session.id]))return [];
      return stored[session.id].map(item=>{
        const index=Number(item.drinkId),qty=Math.floor(Number(item.qty));
        if(!Number.isInteger(index)||!drinks[index]||qty<1)return null;
        const [name,price]=drinks[index];
        return {drinkId:index,name,price,qty:Math.min(qty,99)};
      }).filter(Boolean);
    }
    function saveDrinkCart(userId,items){
      const stored=SC.read(DRINK_CARTS_KEY),carts=stored&&typeof stored==='object'&&!Array.isArray(stored)?stored:{};
      carts[userId]=items.map(item=>({drinkId:item.drinkId,qty:item.qty}));
      return SC.write(DRINK_CARTS_KEY,carts);
    }
    function drinkCartTotal(items){return items.reduce((sum,item)=>sum+item.price*item.qty,0)}
    function promoDetails(code,subtotal){
      const rate={SPORT10:.1,SPORT20:.2}[String(code||'').trim().toUpperCase()];
      return rate&&subtotal>0?{code:String(code).trim().toUpperCase(),discount:Math.round(subtotal*rate)}:null;
    }
    function renderDrinkCart(){
      const items=selectedDrinkCart(),box=$('#drinkCart');
      box.innerHTML=items.length?`<div class="drink-cart-items">${items.map(item=>`<div class="drink-cart-item"><span>${esc(item.name)} <small>${fmtVnd(item.price)} × ${item.qty}</small></span><span class="drink-qty"><button type="button" data-cart-drink="${item.drinkId}" data-cart-action="minus" aria-label="Giảm ${esc(item.name)}">−</button><b>${item.qty}</b><button type="button" data-cart-drink="${item.drinkId}" data-cart-action="plus" aria-label="Tăng ${esc(item.name)}">+</button><button type="button" data-cart-drink="${item.drinkId}" data-cart-action="remove" aria-label="Xóa ${esc(item.name)}">Xóa</button></span></div>`).join('')}<b class="drink-cart-total">Tạm tính đồ uống: ${fmtVnd(drinkCartTotal(items))}</b></div>`:'<p class="s5">Giỏ đồ uống đang trống.</p>';
    }
    function renderDrinks(){
      $('#drinkList').innerHTML=drinks.map(([name,price],index)=>`<article class="community-card"><h3>${esc(name)}</h3><p>${fmtVnd(price)}</p><button class="btn-primary" type="button" data-drink="${index}">Thêm giỏ / đặt kèm sân</button></article>`).join('');
      renderDrinkCart();
    }
    const wheelPrizes=['Mã SPORT10','Mã SPORT20','Tặng nước suối','Giảm 10%','Thử lại lần sau','Chúc may mắn'];
    function setWheelPrize(index,animate){
      const centers=[300,0,60,120,180,240];
      const target=(270-centers[index]+360)%360;
      const wheel=$('#wheelGraphic');
      wheel.style.setProperty('--wheel-rotation',`${1440+target}deg`);
      wheel.classList.remove('spinning','landed');
      if(animate){void wheel.offsetWidth;wheel.classList.add('spinning');window.setTimeout(()=>{wheel.classList.remove('spinning');wheel.classList.add('landed')},1250)}
      else wheel.classList.add('landed');
    }
    function renderWheel(){
      const entry=SC.read('sc_wheel_'+SC.session().id);
      const index=entry&&entry.date===isoDate(new Date())?wheelPrizes.indexOf(entry.prize):-1;
      $('#wheelResult').textContent=index>=0?`Kết quả hôm nay: ${entry.prize}`:'Bạn còn một lượt quay hôm nay.';
      if(index>=0)setWheelPrize(index,false);
      else $('#wheelGraphic').classList.remove('spinning','landed');
    }
    document.querySelectorAll('[data-customer-view]').forEach(link=>link.addEventListener('click',e=>{e.preventDefault();closeMenus();customerView(link.dataset.customerView)}));
    $('#newsSearch').addEventListener('input',renderNews);
    $('#postCreate').addEventListener('click',()=>{
      editingPost=null;$('#postEditorTitle').textContent='Tạo bài đăng';$('#postKind').value='community';$('#postTitle').value='';$('#postContent').value='';$('#postError').textContent='';$('#postEditor').hidden=false;
    });
    $('#postForm').addEventListener('submit',e=>{
      e.preventDefault();
      const title=$('#postTitle').value.trim(),content=$('#postContent').value.trim(),me=SC.session();
      if(!title||!content){$('#postError').textContent='Nhập tiêu đề và nội dung bài đăng.';return}
      const posts=SC.getPosts();
      if(editingPost){
        const post=posts.find(p=>p.id===editingPost&&p.authorId===me.id);
        if(!post){toast('Không tìm thấy bài viết của bạn.');return}
        Object.assign(post,{kind:$('#postKind').value,title,content});
      }else posts.unshift({id:'post-'+Date.now().toString(36),kind:$('#postKind').value,title,content,authorId:me.id,authorRole:'customer',authorName:me.name,createdAt:new Date().toISOString()});
      if(!SC.savePosts(posts)){toast('Không thể lưu bài đăng.');return}
      $('#postEditor').hidden=true;renderMyPosts();toast('Đã lưu bài đăng.');
    });
    document.addEventListener('click',e=>{
      const reader=e.target.closest('[data-read-post]');
      if(reader){const post=SC.getPosts().find(p=>p.id===reader.dataset.readPost);if(post)readPost(post);return}
      const edit=e.target.closest('[data-edit-post]');
      if(edit){
        const post=SC.getPosts().find(p=>p.id===edit.dataset.editPost&&p.authorId===SC.session().id);if(!post)return;
        editingPost=post.id;$('#postEditorTitle').textContent='Sửa bài đăng';$('#postKind').value=post.kind;$('#postTitle').value=post.title;$('#postContent').value=post.content;$('#postError').textContent='';$('#postEditor').hidden=false;return;
      }
      const remove=e.target.closest('[data-delete-post]');
      if(remove){
        const posts=SC.getPosts(),post=posts.find(p=>p.id===remove.dataset.deletePost&&p.authorId===SC.session().id);if(!post)return;
        if(!confirm('Xóa bài đăng này?'))return;
        if(!SC.savePosts(posts.filter(p=>p.id!==post.id))){toast('Không thể xóa bài đăng.');return}
        renderMyPosts();toast('Đã xóa bài đăng.');return;
      }
      const join=e.target.closest('[data-join-team]');
      if(join){
        const list=teams(),team=list.find(t=>t.id===join.dataset.joinTeam);if(!team)return;
        team.memberIds=Array.isArray(team.memberIds)?team.memberIds:[];
        if(!team.memberIds.includes(SC.session().id)){team.memberIds.push(SC.session().id);team.members=(Number(team.members)||0)+1}
        if(!SC.write(teamKey,list)){toast('Không thể lưu thành viên đội.');return}
        renderCommunity();renderAccount();toast('Đã tham gia đội.');
      }
      const drink=e.target.closest('[data-drink]');
      if(drink){
        const session=SC.session(),index=+drink.dataset.drink;
        if(!session||!drinks[index])return;
        const items=selectedDrinkCart(),item=items.find(value=>value.drinkId===index);
        if(item)item.qty=Math.min(99,item.qty+1);else{const [name,price]=drinks[index];items.push({drinkId:index,name,price,qty:1})}
        if(!saveDrinkCart(session.id,items)){toast('Không thể lưu giỏ đồ uống.');return}
        renderDrinkCart();if(det.court)renderPicked();toast('Đã thêm đồ uống vào giỏ.');
        return;
      }
      const cartButton=e.target.closest('[data-cart-drink]');
      if(cartButton){
        const session=SC.session(),index=+cartButton.dataset.cartDrink,items=selectedDrinkCart(),item=items.find(value=>value.drinkId===index);
        if(!session||!item)return;
        const action=cartButton.dataset.cartAction;
        const next=action==='remove'?items.filter(value=>value.drinkId!==index):items.map(value=>value.drinkId!==index?value:{...value,qty:action==='plus'?Math.min(99,value.qty+1):value.qty-1}).filter(value=>value.qty>0);
        if(!saveDrinkCart(session.id,next)){toast('Không thể cập nhật giỏ đồ uống.');return}
        renderDrinkCart();if(det.court)renderPicked();
      }
    });
    $('#teamForm').addEventListener('submit',e=>{
      e.preventDefault();
      const ses=SC.session(),list=teams(),name=$('#teamName').value.trim(),area=$('#teamArea').value.trim();
      if(name.length<2||area.length<2){toast('Nhập tên đội và khu vực hợp lệ.');return}
      list.unshift({id:'team-'+Date.now().toString(36),name,sport:$('#teamSport').value,area,members:Math.max(1,+$('#teamMembers').value||1),memberIds:[ses.id],ownerId:ses.id});
      if(!SC.write(teamKey,list)){toast('Không thể lưu đội.');return}
      e.currentTarget.reset();renderAccount();renderCommunity();toast('Đã tạo đội.');
    });
    $('#accountEditProfile').addEventListener('click',openProfile);
    $('#accountChangePassword').addEventListener('click',openPasswordForm);
    $('#accountTabs').addEventListener('click',e=>{
      const b=e.target.closest('[data-account-tab]');if(!b)return;
      $$('#accountTabs button').forEach(x=>x.classList.toggle('active',x===b));
      $$('.customer-pane').forEach(p=>p.classList.toggle('active',p.id==='account-'+b.dataset.accountTab));
      if(b.dataset.accountTab==='teams')renderAccount();
    });
    $('#communityTabs').addEventListener('click',e=>{
      const b=e.target.closest('[data-community-tab]');if(!b)return;
      $$('#communityTabs button').forEach(x=>x.classList.toggle('active',x===b));
      ['posts','teams'].forEach(k=>$('#community-'+k).classList.toggle('active',b.dataset.communityTab===k));
    });
    $('#orderTabs').addEventListener('click',e=>{
      const b=e.target.closest('[data-order-tab]');if(!b)return;
      $$('#orderTabs button').forEach(x=>x.classList.toggle('active',x===b));
      showMy(b.dataset.orderTab);
    });
    $('#markNotifsRead').addEventListener('click',()=>{
      const me=SC.session().id,all=SC.getNotifs();
      all.filter(n=>n.role==='all'||n.role==='customer').forEach(n=>{n.readBy=Array.isArray(n.readBy)?n.readBy:[];if(!n.readBy.includes(me))n.readBy.push(me)});
      if(!SC.saveNotifs(all)){toast('Không thể cập nhật thông báo.');return}
      renderCustomerNotifs();toast('Đã đánh dấu thông báo đã đọc.');
    });
    function createTicket(type,title,content){
      const ses=SC.session(),all=SC.getTickets();
      all.unshift({id:'ticket-'+Date.now().toString(36),type,role:'customer',authorId:ses.id,title,content,status:'new',createdAt:new Date().toISOString()});
      return SC.saveTickets(all);
    }
    $('#supportForm').addEventListener('submit',e=>{
      e.preventDefault();const title=$('#supportTitle').value.trim(),content=$('#supportContent').value.trim();
      if(title.length<2||content.length<5){toast('Nhập tiêu đề và nội dung hỗ trợ (ít nhất 5 ký tự).');return}
      if(!createTicket('support',title,content)){toast('Không thể lưu yêu cầu hỗ trợ.');return}
      e.currentTarget.reset();toast('Đã gửi yêu cầu hỗ trợ.');
    });
    $('#bugForm').addEventListener('submit',e=>{
      e.preventDefault();const title=$('#bugTitle').value.trim(),content=$('#bugContent').value.trim();
      if(title.length<2||content.length<5){toast('Nhập tiêu đề và mô tả lỗi (ít nhất 5 ký tự).');return}
      if(!createTicket('bug',title,content)){toast('Không thể lưu báo lỗi.');return}
      e.currentTarget.reset();renderCustomerBugs();toast('Đã gửi báo lỗi.');
    });
    $('#spinWheel').addEventListener('click',()=>{
      const key='sc_wheel_'+SC.session().id,existing=SC.read(key),today=isoDate(new Date());
      if(existing&&existing.date===today){renderWheel();toast('Bạn đã quay một lượt hôm nay.');return}
      const index=Math.floor(Math.random()*wheelPrizes.length),prize=wheelPrizes[index];
      if(!SC.write(key,{date:today,prize})){toast('Không thể lưu lượt quay.');return}
      setWheelPrize(index,true);
      $('#wheelResult').textContent=`Chúc mừng bạn: ${prize}!`;
    });
    function applyCustomerHash(){
      const route=(location.hash||'#view-search').slice(1).replace(/^view-/,'');
      const allowed=['search','detail','orders','account','news','community','posts','notifs','support','bug','drinks','wheel'];
      const view=allowed.includes(route)?route:'search';
      if(view==='orders')renderMy(myMode);
      else if(view==='detail')showView('detail');
      else if(view==='search'){refreshCourts();render();showView('home')}
      else customerView(view);
    }
    window.addEventListener('hashchange',applyCustomerHash);
    window.addEventListener('storage',e=>{
      syncAuthUI();
      if(!SC.session())return;
      if(e.key==='sc_courts'){refreshCourts();render()}
      if(e.key===BOOK_KEY){if(det.court){renderSchedule();renderPicked()}refreshCart()}
      if(e.key==='sc_drink_carts'){renderDrinkCart();if(det.court)renderPicked()}
      if(e.key==='sc_posts'){
        const view=(location.hash||'').slice(6);
        if(view==='news')renderNews();
        if(view==='community')renderCommunity();
        if(view==='posts')renderMyPosts();
      }
      if(e.key==='sc_notifs')renderCustomerNotifs();
      if(e.key==='sc_tickets')renderCustomerBugs();
      if(e.key===PROFILE_KEY)renderAccount();
    });
    applyCustomerHash();

    if (new URLSearchParams(location.search).get('auth') === 'register') openAuth('register');
    syncAuthUI();
    renderDrinks();
    render();
  

