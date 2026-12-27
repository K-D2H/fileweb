/* SPORT.COURT - Đăng nhập & phân quyền (bản demo, chạy hoàn toàn trên trình duyệt) */
(function () {
  const SESSION_KEY = 'sc_user', USERS_KEY = 'sc_users', PROFILE_KEY = 'sc_profiles';
  const COURTS_KEY = 'sc_courts', BOOK_KEY = 'sc_bookings';
  const HOME = {
    owner: 'chusan.html',
    customer: 'SPORT_COURT_hoan_chinh_bo_ve_trang_chu.html'
  };
  const DEMO = [
    { role: 'owner',    name: 'Chủ sân demo', id: 'chusan@sportcourt.vn', pw: 'chusan123' },
    { role: 'customer', name: 'Khách demo',   id: 'demo@sportcourt.vn',   pw: '123456' }
  ];
  const norm = v => String(v).trim().toLowerCase().replace(/\s+/g, '');
  const read = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };

  const COURT_ROWS = [
    ['Sân Pickleball FLC','pickleball','FLC, Nam Từ Liêm, Hà Nội','Hà Nội','Phường Mỹ Đình',4.8,124,6,70000],
    ['Sân Cầu Lông Panda','caulong','Cầu Giấy, Hà Nội','Hà Nội','Phường Cầu Giấy',4.6,98,8,60000],
    ['Sân Bóng Đá Gamuda','bongda','Gamuda, Hoàng Mai, Hà Nội','Hà Nội','Phường Hoàng Mai',4.7,156,5,350000],
    ['Sân Pickleball Mỹ Đình','pickleball','Mỹ Đình, Nam Từ Liêm, Hà Nội','Hà Nội','Phường Mỹ Đình',4.5,87,6,75000],
    ['Sân Cầu Lông FLC','caulong','Nam Từ Liêm, Hà Nội','Hà Nội','Phường Mỹ Đình',4.6,102,10,60000],
    ['Sân Bóng Đá Mậu Lương','bongda','Mậu Lương, Hà Đông, Hà Nội','Hà Nội','Phường Hà Đông',4.4,76,7,300000],
    ['Sân Bóng Chuyền Thanh Xuân','bongchuyen','Nguyễn Trãi, Thanh Xuân, Hà Nội','Hà Nội','Phường Thanh Xuân',4.3,54,4,150000],
    ['Sân Pickleball Tân Bình','pickleball','Cộng Hòa, Tân Bình, TP.HCM','TP. Hồ Chí Minh','Phường Tân Bình',4.4,72,5,90000],
    ['Sân Bóng Đá Thủ Đức','bongda','Linh Trung, Thủ Đức, TP.HCM','TP. Hồ Chí Minh','Phường Thủ Đức',4.5,188,6,400000],
    ['Sân Cầu Lông Gò Vấp','caulong','Quang Trung, Gò Vấp, TP.HCM','TP. Hồ Chí Minh','Phường Gò Vấp',3.9,59,6,70000],
    ['Sân Bóng Chuyền Sơn Trà','bongchuyen','Sơn Trà, Đà Nẵng','Đà Nẵng','Phường Sơn Trà',4.6,52,4,140000],
    ['Sân Pickleball Hải Châu','pickleball','Nguyễn Văn Linh, Đà Nẵng','Đà Nẵng','Phường Hải Châu',4.3,38,4,80000],
    ['Sân Bóng Đá Cầu Giấy VIP','bongda','Trần Thái Tông, Cầu Giấy, Hà Nội','Hà Nội','Phường Cầu Giấy',4.8,215,4,450000],
    ['Sân Cầu Lông Lin Sport','caulong','Linh Đàm, Hoàng Mai, Hà Nội','Hà Nội','Phường Hoàng Mai',4.5,68,6,65000],
    ['Sân Pickleball Thủ Đức','pickleball','Võ Văn Ngân, Thủ Đức, TP.HCM','TP. Hồ Chí Minh','Phường Thủ Đức',4.6,65,4,95000],
    ['Sân Bóng Chuyền Tân Bình','bongchuyen','Hoàng Văn Thụ, Tân Bình, TP.HCM','TP. Hồ Chí Minh','Phường Tân Bình',4.1,47,3,130000],
    ['Sân Bóng Đá Mỹ Đình Arena','bongda','Lê Đức Thọ, Nam Từ Liêm, Hà Nội','Hà Nội','Phường Mỹ Đình',4.9,320,4,500000],
    ['Sân Cầu Lông Gamuda','caulong','Gamuda Gardens, Hoàng Mai, Hà Nội','Hà Nội','Phường Hoàng Mai',4.6,91,8,60000],
    ['Sân Pickleball Thanh Xuân','pickleball','Khuất Duy Tiến, Thanh Xuân, Hà Nội','Hà Nội','Phường Thanh Xuân',4.2,44,5,75000],
    ['Sân Bóng Đá Hà Đông Star','bongda','Quang Trung, Hà Đông, Hà Nội','Hà Nội','Phường Hà Đông',4.5,112,6,320000],
    ['Sân Cầu Lông Thủ Đức Pro','caulong','Phạm Văn Đồng, Thủ Đức, TP.HCM','TP. Hồ Chí Minh','Phường Thủ Đức',4.7,84,10,75000],
    ['Sân Bóng Chuyền Cầu Giấy','bongchuyen','Duy Tân, Cầu Giấy, Hà Nội','Hà Nội','Phường Cầu Giấy',4.4,39,3,160000],
    ['Sân Bóng Đá Sơn Trà','bongda','Ngô Quyền, Sơn Trà, Đà Nẵng','Đà Nẵng','Phường Sơn Trà',4.0,81,4,310000],
    ['Sân Pickleball Gò Vấp','pickleball','Phan Văn Trị, Gò Vấp, TP.HCM','TP. Hồ Chí Minh','Phường Gò Vấp',4.5,61,6,85000],
    ['Sân Cầu Lông Hải Châu','caulong','Trần Phú, Hải Châu, Đà Nẵng','Đà Nẵng','Phường Hải Châu',4.4,53,6,55000],
    ['Sân Bóng Đá Thanh Xuân','bongda','Lê Văn Lương, Thanh Xuân, Hà Nội','Hà Nội','Phường Thanh Xuân',4.6,145,5,380000],
    ['Sân Pickleball Hoàng Mai','pickleball','Tam Trinh, Hoàng Mai, Hà Nội','Hà Nội','Phường Hoàng Mai',4.7,79,6,70000],
    ['Sân Bóng Chuyền Hà Đông','bongchuyen','Tố Hữu, Hà Đông, Hà Nội','Hà Nội','Phường Hà Đông',4.2,34,4,140000],
    ['Sân Cầu Lông Tân Bình','caulong','Trường Chinh, Tân Bình, TP.HCM','TP. Hồ Chí Minh','Phường Tân Bình',4.5,96,8,70000],
    ['Sân Bóng Đá Hải Châu','bongda','2 Tháng 9, Hải Châu, Đà Nẵng','Đà Nẵng','Phường Hải Châu',4.3,133,4,340000],
    ['Sân Pickleball Sơn Trà','pickleball','Võ Nguyên Giáp, Sơn Trà, Đà Nẵng','Đà Nẵng','Phường Sơn Trà',4.8,67,5,90000],
    ['Sân Bóng Chuyền Gò Vấp','bongchuyen','Nguyễn Oanh, Gò Vấp, TP.HCM','TP. Hồ Chí Minh','Phường Gò Vấp',4.3,42,3,135000]
  ];
  const OWNERS = [
    { name:'Nguyễn Minh Tuấn', bank:'MB Bank', bankCode:'MB', acc:'0123456789' },
    { name:'Trần Thu Hà', bank:'Vietcombank', bankCode:'VCB', acc:'1012345678' }
  ];
  const pad = n => String(n).padStart(2, '0');
  const localDate = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const seedCourts = () => COURT_ROWS.map((r, i) => {
    const owner = OWNERS[i % OWNERS.length];
    return {
      id:i, name:r[0], type:r[1], addr:r[2], province:r[3], ward:r[4], rating:r[5], reviews:r[6],
      r0:r[5], n0:r[6], count:r[7], price:r[8], sponsored:i < 2,
      amenities:[['Có mái che','Xác nhận ngay'],['Đèn LED','Xác nhận ngay'],['Có mái che','Đèn LED'],['Bãi đỗ xe','Xác nhận ngay']][i % 4],
      slots:[0,2,4,6].map(k => ['14:00','15:00','16:00','17:00','18:00','19:00','20:00','21:00'][(i+k)%8]).sort(),
      owner:owner.name,
      bank:owner.bank, bankCode:owner.bankCode, acc:owner.acc,
      status:'on', openHour:6, closeHour:22, blocks:[]
    };
  });
  function bookingEnd(b) {
    const keys = b && Array.isArray(b.slots) ? b.slots : [];
    return keys.reduce((latest, key) => {
      const parts = String(key).split('|'), date = parts[1], hour = Number(parts[3]);
      const end = new Date(`${date}T${pad(hour + 1)}:00:00`);
      return Number.isNaN(end.getTime()) ? latest : (end > latest ? end : latest);
    }, new Date(0));
  }
  function isBookingPast(b) {
    return !!b && b.status === 'confirmed' && Array.isArray(b.slots) && b.slots.length > 0 && bookingEnd(b) <= new Date();
  }
  function seedBookings() {
    const now = new Date(), days = [3, 8, -4, -28, -55, -82, -45], courts = seedCourts();
    return days.map((offset, i) => {
      const d = new Date(now); d.setDate(d.getDate() + offset);
      const h = offset > 0 ? 19 : 18, court = courts[i];
      const date = localDate(d), sub = 1 + (i % court.count);
      return {
        code:`SCDEMO${i+1}`, courtId:court.id, courtName:court.name,
        user:i % 3 ? 'guest@sportcourt.vn' : 'demo@sportcourt.vn',
        slots:[`${court.id}|${date}|${sub}|${h}`], total:court.price,
        payMethod:'VietQR', status:i === 6 ? 'cancelled' : 'confirmed',
        recurring:null, createdAt:new Date(d.getTime() - 86400000).toISOString(), review:null
      };
    });
  }
  function getCourts() {
    let courts = read(COURTS_KEY);
    if (!Array.isArray(courts)) { courts = seedCourts(); write(COURTS_KEY, courts); }
    let changed = false;
    courts = courts.map(source => {
      const court = source || {};
      ['phone', 'email', 'accName', 'blockedSlots'].forEach(key => {
        if (Object.prototype.hasOwnProperty.call(court, key)) { delete court[key]; changed = true; }
      });
      if (!Array.isArray(court.blocks)) { court.blocks = []; changed = true; }
      return court;
    });
    if (changed) write(COURTS_KEY, courts);
    return courts;
  }
  function saveCourts(arr) {
    const safe = (Array.isArray(arr) ? arr : []).map(c => {
      const copy = {};
      Object.keys(c || {}).forEach(k => {
        if (['phone', 'email', 'accName', 'blockedSlots'].includes(k)) return;
        const v = c[k];
        if (typeof File !== 'undefined' && v instanceof File) return;
        if (Array.isArray(v)) copy[k] = v.filter(x =>
          !(typeof File !== 'undefined' && x instanceof File) &&
          !(k === 'imgs' && typeof x === 'string' && x.startsWith('blob:'))
        );
        else copy[k] = v;
      });
      return copy;
    });
    return write(COURTS_KEY, safe);
  }
  function getBookings() {
    let bookings = read(BOOK_KEY);
    if (!Array.isArray(bookings)) { bookings = seedBookings(); write(BOOK_KEY, bookings); }
    const profiles = read(PROFILE_KEY) || {};
    let profilesChanged = false, bookingsChanged = false;
    const safeBookings = bookings.map(source => {
      const b = source || {};
      if (b && b.user && (b.name || b.phone || b.email)) {
        profiles[b.user] = { ...(profiles[b.user] || {}), ...(b.name ? { name:b.name } : {}),
          ...(b.phone ? { phone:b.phone } : {}), ...(b.email ? { email:b.email } : {}) };
        profilesChanged = true;
      }
      const clean = {
        code:b.code, courtId:b.courtId, courtName:b.courtName, user:b.user || '',
        slots:Array.isArray(b.slots) ? b.slots : [], total:Number(b.total) || 0,
        payMethod:b.payMethod || 'VietQR', status:b.status || 'confirmed',
        recurring:b.recurring == null ? null : b.recurring,
        createdAt:b.createdAt || new Date().toISOString(), review:b.review == null ? null : b.review,
        note:String(b.note || ''), drinks:Array.isArray(b.drinks) ? b.drinks : [],
        promoCode:String(b.promoCode || ''), discount:Number(b.discount) || 0
      };
      if (Object.keys(b).some(key => !Object.prototype.hasOwnProperty.call(clean, key)) ||
          Object.keys(clean).some(key => !Object.prototype.hasOwnProperty.call(b, key))) bookingsChanged = true;
      return clean;
    });
    if (profilesChanged) write(PROFILE_KEY, profiles);
    if (bookingsChanged) write(BOOK_KEY, safeBookings);
    return safeBookings;
  }
  const saveBookings = arr => write(BOOK_KEY, (Array.isArray(arr) ? arr : []).map(b => ({
    code:b.code, courtId:b.courtId, courtName:b.courtName, user:b.user || '',
    slots:Array.isArray(b.slots) ? b.slots : [], total:Number(b.total) || 0,
    payMethod:b.payMethod || 'VietQR', status:b.status || 'confirmed',
    recurring:b.recurring == null ? null : b.recurring,
    createdAt:b.createdAt || new Date().toISOString(), review:b.review == null ? null : b.review,
    note:String(b.note || ''), drinks:Array.isArray(b.drinks) ? b.drinks : [],
    promoCode:String(b.promoCode || ''), discount:Number(b.discount) || 0
  })));
  function getPosts() {
    const now = Date.now();
    const isoAgo = days => new Date(now - days * 864e5).toISOString();
    const seedPosts = [
      { id:'news-1', kind:'news', title:'SPORT.COURT ra mắt nền tảng đặt sân', content:'Tìm sân, xem giờ trống và đặt lịch trên một nền tảng.', authorId:'sportcourt', authorRole:'system', authorName:'SPORT.COURT', createdAt:isoAgo(12) },
      { id:'news-2', kind:'news', title:'Mẹo chọn khung giờ phù hợp', content:'Kiểm tra lịch trống và giá trước khi xác nhận đơn đặt.', authorId:'sportcourt', authorRole:'system', authorName:'SPORT.COURT', createdAt:isoAgo(10) },
      { id:'news-3', kind:'news', title:'Cùng xây dựng cộng đồng thể thao', content:'Chia sẻ tin tức và hoạt động thể thao với cộng đồng.', authorId:'sportcourt', authorRole:'system', authorName:'SPORT.COURT', createdAt:isoAgo(9) },
      { id:'community-1', kind:'community', title:'Rủ đội chơi cầu lông cuối tuần', content:'Tìm thêm thành viên chơi giao lưu cuối tuần tại khu vực Cầu Giấy.', authorId:'sportcourt', authorRole:'customer', authorName:'Cộng đồng SPORT.COURT', createdAt:isoAgo(8) },
      { id:'community-2', kind:'community', title:'Chia sẻ kinh nghiệm Pickleball', content:'Chia sẻ mẹo tập luyện, chọn vợt và tìm sân chơi phù hợp cho người mới.', authorId:'sportcourt', authorRole:'customer', authorName:'Cộng đồng SPORT.COURT', createdAt:isoAgo(7) },
      { id:'community-user-1', kind:'community', title:'Tìm 2 bạn giao lưu bóng đá 7 người tối thứ 5', content:'Đội mình đá ở khu vực Mỹ Đình khung 19:00–20:30, trình độ phong trào vui vẻ, chia đều tiền sân.', authorId:'demo@sportcourt.vn', authorRole:'customer', authorName:'Nguyễn Hoàng Nam', createdAt:isoAgo(5) },
      { id:'community-user-2', kind:'community', title:'Nhóm cầu lông sáng sớm mở thêm suất cố định', content:'Nhóm chơi đều đặn thứ 2–4–6 từ 06:00–07:30 tại sân Panda, phù hợp bạn đi làm gần Cầu Giấy.', authorId:'ngoc.tran@example.com', authorRole:'customer', authorName:'Trần Bảo Ngọc', createdAt:isoAgo(4) },
      { id:'community-user-3', kind:'community', title:'Hội Pickleball Thủ Đức rủ kèo cuối tuần', content:'Chiều thứ 7 tuần này bên mình đặt sẵn 2 sân, mời anh chị em trình độ cơ bản – trung bình tham gia.', authorId:'minh.le@example.com', authorRole:'customer', authorName:'Lê Quốc Minh', createdAt:isoAgo(3) },
      { id:'community-user-4', kind:'community', title:'Xin gợi ý sân bóng chuyền có mái che ở Hà Nội', content:'Đội mình đang tìm sân trong nhà hoặc có mái che tốt khu vực Thanh Xuân, Hà Đông để đá cố định hàng tuần.', authorId:'hoa.pham@example.com', authorRole:'customer', authorName:'Phạm Thu Hoa', createdAt:isoAgo(2) },
      { id:'owner-post-1', kind:'news', title:'Ưu đãi 15% khung giờ sáng cho nhóm đặt cố định', content:'Áp dụng từ thứ 2 đến thứ 6 khung 06:00–11:00 khi đặt lịch cố định từ 4 tuần trở lên.', authorId:'chusan@sportcourt.vn', authorRole:'owner', authorName:'Chủ sân demo', createdAt:isoAgo(6) },
      { id:'owner-post-2', kind:'news', title:'Hoàn tất nâng cấp hệ thống đèn LED chống chói', content:'Cụm sân đã thay mới toàn bộ đèn LED 200W giúp tầm nhìn rõ hơn vào các khung giờ tối.', authorId:'chusan@sportcourt.vn', authorRole:'owner', authorName:'Chủ sân demo', createdAt:isoAgo(5) },
      { id:'owner-post-3', kind:'community', title:'Mở đăng ký giải giao lưu nội bộ tháng này', content:'Chủ sân tổ chức giải giao lưu 8 đội phong trào cuối tháng, giải thưởng và nước uống miễn phí cho đội tham dự.', authorId:'chusan@sportcourt.vn', authorRole:'owner', authorName:'Chủ sân demo', createdAt:isoAgo(4) },
      { id:'owner-post-4', kind:'news', title:'Thông báo bảo trì định kỳ sân số 2', content:'Sân số 2 tạm ngưng nhận đặt sáng Chủ nhật tuần này để kiểm tra mặt sân và vệ sinh lưới.', authorId:'chusan@sportcourt.vn', authorRole:'owner', authorName:'Chủ sân demo', createdAt:isoAgo(3) },
      { id:'owner-post-5', kind:'community', title:'Dịch vụ cho thuê vợt & bóng mới tại quầy lễ tân', content:'Khách chưa kịp chuẩn bị dụng cụ có thể thuê vợt Pickleball và cầu lông chất lượng tốt ngay tại quầy.', authorId:'chusan@sportcourt.vn', authorRole:'owner', authorName:'Chủ sân demo', createdAt:isoAgo(2) },
      { id:'owner-post-6', kind:'news', title:'Cập nhật bảng giá cuối tuần và ngày lễ', content:'Chủ sân đã đồng bộ bảng giá mới cho khung giờ vàng cuối tuần, quý khách xem trực tiếp trước khi đặt.', authorId:'chusan@sportcourt.vn', authorRole:'owner', authorName:'Chủ sân demo', createdAt:isoAgo(1) }
    ];
    let posts = read('sc_posts');
    if (!Array.isArray(posts)) {
      posts = seedPosts;
      write('sc_posts', posts);
      write('sc_posts_seed_v2', true);
    } else if (!read('sc_posts_seed_v2')) {
      const existingIds = new Set(posts.map(p => String(p.id)));
      const missing = seedPosts.filter(p => !existingIds.has(String(p.id)));
      if (missing.length) {
        posts = [...missing, ...posts];
        write('sc_posts', posts);
      }
      write('sc_posts_seed_v2', true);
    }
    return posts;
  }
  const savePosts = arr => write('sc_posts', Array.isArray(arr) ? arr : []);
  const getTickets = () => {
    let items = read('sc_tickets');
    if (!Array.isArray(items)) { items = []; write('sc_tickets', items); }
    return items;
  };
  const saveTickets = arr => write('sc_tickets', Array.isArray(arr) ? arr : []);
  function getNotifs() {
    const now = Date.now();
    const isoHrsAgo = h => new Date(now - h * 36e5).toISOString();
    const seedNotifs = [
      { id:'notif-1', role:'all', title:'Chào mừng đến SPORT.COURT', content:'Khám phá và đặt sân thể thao dễ dàng trên cùng một nền tảng.', date:isoHrsAgo(120), readBy:['chusan@sportcourt.vn'] },
      { id:'notif-2', role:'customer', title:'Kiểm tra thông tin hồ sơ', content:'Cập nhật thông tin liên hệ để thuận tiện khi đặt sân.', date:isoHrsAgo(96), readBy:[] },
      { id:'notif-3', role:'owner', title:'Quản lý lịch sân', content:'Cập nhật giờ hoạt động và lịch chặn để khách xem chính xác.', date:isoHrsAgo(72), readBy:[] },
      { id:'notif-4', role:'owner', title:'Có 2 đơn đặt sân mới cuối tuần', content:'Hai khung giờ tối thứ 7 đã được khách xác nhận thanh toán qua VietQR. Vui lòng kiểm tra lịch sân.', date:isoHrsAgo(36), readBy:[] },
      { id:'notif-5', role:'owner', title:'Báo cáo doanh thu tuần đã sẵn sàng', content:'Tổng hợp doanh thu và tỷ lệ lấp đầy sân tuần vừa qua đã được cập nhật trong mục Trang chủ.', date:isoHrsAgo(20), readBy:['chusan@sportcourt.vn'] },
      { id:'notif-6', role:'all', title:'Lưu ý cập nhật giá ngày lễ', content:'Các sân có chính sách giá riêng cho dịp lễ vui lòng kiểm tra tab Ngày lễ trước khi mở lịch.', date:isoHrsAgo(12), readBy:['chusan@sportcourt.vn'] },
      { id:'notif-7', role:'owner', title:'Nhắc lịch bảo trì sân định kỳ', content:'Bạn có lịch kiểm tra đèn chiếu sáng và mặt sân dự kiến vào cuối tuần này.', date:isoHrsAgo(5), readBy:[] },
      { id:'notif-8', role:'owner', title:'Yêu cầu rút tiền demo đã hoàn tất', content:'Giao dịch rút tiền thử nghiệm gần nhất của bạn đã được chuyển sang trạng thái hoàn tất.', date:isoHrsAgo(2), readBy:['chusan@sportcourt.vn'] }
    ];
    let items = read('sc_notifs');
    if (!Array.isArray(items)) {
      items = seedNotifs;
      write('sc_notifs', items);
      write('sc_notifs_seed_v2', true);
    } else if (!read('sc_notifs_seed_v2')) {
      const existingIds = new Set(items.map(n => String(n.id)));
      const missing = seedNotifs.filter(n => !existingIds.has(String(n.id)));
      if (missing.length) {
        items = [...missing, ...items];
        write('sc_notifs', items);
      }
      write('sc_notifs_seed_v2', true);
    }
    return items;
  }
  const saveNotifs = arr => write('sc_notifs', Array.isArray(arr) ? arr : []);
  getCourts();
  getBookings();

  function session() {
    const s = read(SESSION_KEY);
    if (!s || !s.id) return null;
    const demo = DEMO.find(a => a.id === s.id);
    const users = read(USERS_KEY);
    const account = Array.isArray(users) ? users.find(u => u.id === s.id) : null;
    return { name: s.name, id: s.id, role: demo ? demo.role : account && account.role === 'owner' ? 'owner' : 'customer' };
  }

  function register(name, id, pw, role) {
    name = String(name).trim();
    pw = String(pw);
    const cleanId = norm(id);
    if (name.length < 2 || !cleanId || pw.length < 6 || !['customer', 'owner'].includes(role)) return false;
    const users = read(USERS_KEY);
    const list = Array.isArray(users) ? users : [];
    if (DEMO.some(a => a.id === cleanId) || list.some(u => u.id === cleanId)) return false;
    list.push({ name: String(name).trim(), id: cleanId, pw, role });
    return write(USERS_KEY, list);
  }

  function login(id, pw) {
    id = norm(id);
    const demo = DEMO.find(a => a.id === id);
    const list = read(USERS_KEY);
    const acc = demo
      ? (demo.pw === pw ? demo : null)
      : (Array.isArray(list) ? list : []).find(u => u.id === id && u.pw === pw);
    if (!acc) return null;
    const s = { name: acc.name, id: acc.id, role: demo ? demo.role : acc.role || 'customer' };
    return write(SESSION_KEY, s) ? s : null;
  }

  function logout() {
    try { localStorage.removeItem(SESSION_KEY); } catch {}
    location.replace('index.html');
  }

  /* Customer and owner areas require a signed-in account. */
  function guard(role) {
    const check = () => {
      const s = session();
      if (!s) location.replace('index.html#login');
      else if (s.role !== role) location.replace(HOME[s.role]);
    };
    check();
    window.addEventListener('pageshow', check);               // nút Quay lại
    window.addEventListener('storage', e => {                 // đăng xuất/đổi tài khoản ở tab khác
      if (e.key === SESSION_KEY || e.key === null) location.reload();
    });
  }

  getPosts();
  getNotifs();
  window.SC = { DEMO, HOME, norm, session, login, logout, guard, read, write, register,
    getCourts, saveCourts, getBookings, saveBookings, bookingEnd, isBookingPast,
    getPosts, savePosts, getTickets, saveTickets, getNotifs, saveNotifs,
    isDemo: id => DEMO.some(a => a.id === norm(id)) };
})();

/* Trang khai báo data-guard trên thẻ script sẽ được kiểm tra quyền ngay khi tải */
if (document.currentScript?.dataset?.guard) SC.guard(document.currentScript.dataset.guard);
