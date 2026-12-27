const $ = s => document.querySelector(s);
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^(0\d{9}|\+84\d{9})$/;
const go = user => location.replace(SC.HOME[user.role] || SC.HOME.customer);
let toastTimer;

function showToast(message) {
  const toast = $('#portalToast');
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2600);
}

function route() {
  const requested = (location.hash || '#intro').slice(1);
  const view = ['intro', 'about', 'contact', 'login', 'register'].includes(requested) ? requested : 'intro';
  document.querySelectorAll('.portal-view').forEach(section => section.classList.toggle('active', section.id === view));
  document.querySelectorAll('.portal-nav a[href^="#"]').forEach(link => {
    const active = link.getAttribute('href') === `#${view}`;
    link.classList.toggle('active', active);
    if (active) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
  $('#err').textContent = '';
  $('#regErr').textContent = '';
  $('#contactMsg').textContent = '';
  $('#contactMsg').className = 'form-msg';
  const user = SC.session();
  if (user && (view === 'login' || view === 'register')) go(user);
  window.scrollTo(0, 0);
}

const current = SC.session();
if (current && ['#login', '#register'].includes(location.hash)) go(current);
window.addEventListener('hashchange', route);
route();
document.querySelectorAll('[data-preselect-role="owner"]').forEach(link => {
  link.addEventListener('click', () => { $('#regRole').value = 'owner'; });
});

SC.DEMO.forEach(account => {
  const button = document.createElement('button');
  button.type = 'button';
  button.innerHTML = `<span><b>${account.role === 'owner' ? 'Chủ sân' : 'Khách đặt sân'}</b><small>${account.id} · ${account.pw}</small></span><em>Vào →</em>`;
  button.addEventListener('click', () => {
    $('#id').value = account.id;
    $('#pw').value = account.pw;
    $('#f').requestSubmit();
  });
  $('#demos').append(button);
});

$('#eye').addEventListener('click', () => {
  const input = $('#pw');
  input.type = input.type === 'password' ? 'text' : 'password';
  $('#eye').textContent = input.type === 'password' ? 'Hiện' : 'Ẩn';
});

$('#f').addEventListener('submit', event => {
  event.preventDefault();
  const user = SC.login($('#id').value, $('#pw').value);
  if (!user) {
    $('#err').textContent = 'Tài khoản hoặc mật khẩu không chính xác.';
    return;
  }
  go(user);
});

$('#registerForm').addEventListener('submit', event => {
  event.preventDefault();
  const name = $('#regName').value.trim();
  const id = $('#regId').value.trim().toLowerCase().replace(/\s+/g, '');
  const password = $('#regPw').value;
  const role = $('#regRole').value;
  const validId = EMAIL_RE.test(id) || PHONE_RE.test(id);
  if (name.length < 2 || !id || !password) {
    $('#regErr').textContent = 'Họ tên cần ít nhất 2 ký tự và các trường còn lại không được để trống.';
    return;
  }
  if (!validId || password.length < 6) {
    $('#regErr').textContent = 'Email/số điện thoại không hợp lệ hoặc mật khẩu dưới 6 ký tự.';
    return;
  }
  if (!SC.register(name, id, password, role)) {
    $('#regErr').textContent = 'Tài khoản đã tồn tại hoặc không thể lưu. Vui lòng thử lại.';
    return;
  }
  event.currentTarget.reset();
  $('#regErr').textContent = '';
  $('#id').value = id;
  $('#pw').value = '';
  $('#err').textContent = '';
  location.hash = '#login';
  showToast('Đăng ký thành công. Hãy đăng nhập để tiếp tục.');
});

$('#contactForm').addEventListener('submit', event => {
  event.preventDefault();
  const name = $('#contactName').value.trim();
  const email = $('#contactEmail').value.trim();
  const message = $('#contactMessage').value.trim();
  const result = $('#contactMsg');
  if (!name || !EMAIL_RE.test(email) || !message) {
    result.className = 'form-msg error';
    result.textContent = 'Vui lòng nhập họ tên, email hợp lệ và nội dung liên hệ.';
    return;
  }
  const tickets = SC.getTickets();
  tickets.unshift({
    id: `contact-${Date.now().toString(36)}`, type: 'contact', role: 'guest',
    authorId: email, title: 'Liên hệ từ ' + name, content: message,
    status: 'new', createdAt: new Date().toISOString()
  });
  if (!SC.saveTickets(tickets)) {
    result.className = 'form-msg error';
    result.textContent = 'Không thể lưu lời nhắn. Vui lòng thử lại.';
    return;
  }
  event.currentTarget.reset();
  result.className = 'form-msg';
  result.textContent = '';
  showToast('Đã ghi nhận lời nhắn. Cảm ơn bạn đã liên hệ!');
});
