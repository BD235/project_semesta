/**
 * Pengganti atribut `onclick` inline (diblokir oleh CSP production)
 * serta pengendali interaktif:
 * - Panel Bukaan Partitur (Sebelah Kanan) & Pengaturan
 * - Status Akun Pengguna, Riwayat Transaksi, & Notifikasi Masuk dari Database (Supabase / D1)
 * - Fallback Logo Ikon Musik otomatis jika gambar partitur tidak ada / gagal dimuat
 */

interface StoredUser {
  id?: string | number;
  email: string;
  name: string;
  role: string;
  provider?: string;
}

interface NotificationItem {
  id: number | string;
  title: string;
  message: string;
  linkUrl: string;
  isRead: boolean;
}

interface OrderHistoryItem {
  orderCode: string;
  scoreTitle: string;
  scoreSlug: string;
  amount: number;
  paymentStatus: string;
}

const USER_STORAGE_KEY = 'partiatur-user';

function applyStoredTheme() {
  try {
    const saved = localStorage.getItem('partiatur-theme');
    if (saved === 'partiatur-dark' || saved === 'partiatur-light') {
      document.documentElement.setAttribute('data-theme', saved);
      updateThemeLabel(saved);
    }
  } catch {
    // Abaikan jika storage diblokir
  }
}

function updateThemeLabel(theme: string) {
  const label = document.getElementById('theme-status-label');
  if (label) {
    label.textContent = theme === 'partiatur-dark' ? 'Mode Malam' : 'Kertas Terang';
  }
}

function getStoredUser(): StoredUser | null {
  try {
    const raw = localStorage.getItem(USER_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredUser>;
    if (parsed && typeof parsed.name === 'string' && parsed.name.trim()) {
      return {
        id: parsed.id,
        email: typeof parsed.email === 'string' && parsed.email.trim() ? parsed.email.trim() : '',
        name: parsed.name.trim(),
        role: typeof parsed.role === 'string' && parsed.role.trim() ? parsed.role.trim() : 'Pencari Partitur',
        provider: parsed.provider,
      };
    }
  } catch {
    // Abaikan jika gagal parse
  }
  return null;
}

function escapeClientHtml(text: string): string {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderNotificationsList(notifications: NotificationItem[], orders: OrderHistoryItem[]) {
  const notifUserView = document.getElementById('notif-user-view');
  const notifUserMobile = document.getElementById('notif-user-view-mobile');
  const notifCount = document.getElementById('notif-badge-count');
  const notifCountMobile = document.getElementById('notif-badge-count-mobile');
  const notifDot = document.getElementById('notif-unread-dot');
  const notifDotMobile = document.getElementById('notif-unread-dot-mobile');

  const totalItems = notifications.length + orders.length;
  const countLabel = `${totalItems} Baru`;
  if (notifCount) notifCount.textContent = countLabel;
  if (notifCountMobile) notifCountMobile.textContent = countLabel;

  if (totalItems > 0) {
    notifDot?.classList.remove('hidden');
    notifDotMobile?.classList.remove('hidden');
  } else {
    notifDot?.classList.add('hidden');
    notifDotMobile?.classList.add('hidden');
    return;
  }

  const itemsHtml: string[] = [];

  for (const ord of orders.slice(0, 3)) {
    const statusLabel = ord.paymentStatus === 'paid' ? 'LUNAS (Siap Unduh PDF)' : 'MENUNGGU QRIS';
    itemsHtml.push(`
      <a href="/pesanan/pulihkan?code=${encodeURIComponent(ord.orderCode)}" class="block p-3.5 hover:bg-base-200 transition-colors">
        <div class="flex items-center justify-between gap-2">
          <span class="font-bold text-base-content">${escapeClientHtml(ord.orderCode)}</span>
          <span class="px-1.5 py-0.5 bg-secondary border border-ink text-badge font-bold">${escapeClientHtml(statusLabel)}</span>
        </div>
        <div class="text-caption font-semibold text-base-content mt-0.5">${escapeClientHtml(ord.scoreTitle)}</div>
      </a>
    `);
  }

  for (const n of notifications.slice(0, 4)) {
    itemsHtml.push(`
      <a href="${escapeClientHtml(n.linkUrl || '/pesanan/pulihkan')}" class="block p-3.5 hover:bg-base-200 transition-colors">
        <div class="font-bold text-base-content">${escapeClientHtml(n.title)}</div>
        <p class="text-badge text-base-content/75 leading-relaxed mt-0.5">${escapeClientHtml(n.message)}</p>
      </a>
    `);
  }

  const combined = itemsHtml.join('');
  if (notifUserView && combined) notifUserView.innerHTML = combined;
  if (notifUserMobile && combined) notifUserMobile.innerHTML = combined;
}

async function fetchUserDashboardFromDb() {
  try {
    const res = await fetch('/api/user/me');
    if (res.status === 401) {
      // Sesi telah kedaluwarsa atau tidak valid di server
      try {
        localStorage.removeItem(USER_STORAGE_KEY);
      } catch {
        // Abaikan
      }
      syncUserAccountUI();
      return;
    }
    if (!res.ok) return;
    const data = (await res.json()) as {
      notifications?: NotificationItem[];
      orders?: OrderHistoryItem[];
    };
    renderNotificationsList(data.notifications || [], data.orders || []);
  } catch {
    // Abaikan jika sedang offline
  }
}

function syncUserAccountUI() {
  const user = getStoredUser();

  const guestBtn = document.getElementById('navbar-account-guest');
  const userDropdown = document.getElementById('navbar-account-user') as HTMLDetailsElement | null;
  const userNameEl = document.getElementById('navbar-user-name');
  const userRoleEl = document.getElementById('navbar-user-role');
  const menuNameEl = document.getElementById('navbar-menu-user-name');
  const menuEmailEl = document.getElementById('navbar-menu-user-email');

  const notifDot = document.getElementById('notif-unread-dot');
  const notifDotMobile = document.getElementById('notif-unread-dot-mobile');
  const notifCount = document.getElementById('notif-badge-count');
  const notifCountMobile = document.getElementById('notif-badge-count-mobile');
  const notifGuestView = document.getElementById('notif-guest-view');
  const notifUserView = document.getElementById('notif-user-view');
  const notifGuestMobile = document.getElementById('notif-guest-view-mobile');
  const notifUserMobile = document.getElementById('notif-user-view-mobile');
  const notifWelcome = document.getElementById('notif-welcome-title');

  if (user) {
    // State: SUDAH MASUK -> Tampilkan komponen akun dengan menu dropdown & notifikasi masuk dari DB
    guestBtn?.classList.add('hidden');
    guestBtn?.classList.remove('flex');
    userDropdown?.classList.remove('hidden');

    if (userNameEl) userNameEl.textContent = user.name;
    if (userRoleEl) userRoleEl.textContent = user.role;
    if (menuNameEl) menuNameEl.textContent = user.name;
    if (menuEmailEl) menuEmailEl.textContent = user.email || user.role;
    if (notifWelcome) notifWelcome.textContent = `Halo, ${user.name}`;

    notifDot?.classList.add('hidden');
    notifDotMobile?.classList.add('hidden');
    if (notifCount) notifCount.textContent = '0 Baru';
    if (notifCountMobile) notifCountMobile.textContent = '0 Baru';

    notifGuestView?.classList.add('hidden');
    notifUserView?.classList.remove('hidden');
    notifGuestMobile?.classList.add('hidden');
    notifUserMobile?.classList.remove('hidden');

    fetchUserDashboardFromDb();
  } else {
    // State: BELUM MASUK -> Tanpa menu tambahan di akun & belum ada notifikasi masuk
    guestBtn?.classList.remove('hidden');
    guestBtn?.classList.add('flex');
    if (userDropdown) {
      userDropdown.removeAttribute('open');
      userDropdown.classList.add('hidden');
    }

    notifDot?.classList.add('hidden');
    notifDotMobile?.classList.add('hidden');
    if (notifCount) notifCount.textContent = '0 Baru';
    if (notifCountMobile) notifCountMobile.textContent = '0 Baru';

    notifGuestView?.classList.remove('hidden');
    notifUserView?.classList.add('hidden');
    notifGuestMobile?.classList.remove('hidden');
    notifUserMobile?.classList.add('hidden');
  }
}

applyStoredTheme();
syncUserAccountUI();

// Fallback otomatis ke Logo Ikon Musik jika ada elemen <img data-score-img> yang gagal dimuat
window.addEventListener(
  'error',
  (event) => {
    const target = event.target;
    if (target instanceof HTMLImageElement && target.hasAttribute('data-score-img')) {
      target.classList.add('hidden');
      target.classList.remove('block');
      const fallback = target.parentElement?.querySelector<HTMLElement>('[data-score-fallback]');
      if (fallback) {
        fallback.classList.remove('hidden');
        fallback.classList.add('flex');
      }
    }
  },
  true
);

// Tab switching di dialog masuk/daftar akun
const tabLogin = document.getElementById('tab-btn-login');
const tabRegister = document.getElementById('tab-btn-register');
const modeInput = document.getElementById('user-auth-mode') as HTMLInputElement | null;
const registerFields = document.getElementById('register-fields-group');
const modalTitle = document.getElementById('user-modal-title');
const modalSubtitle = document.getElementById('user-modal-subtitle');
const switchModeBtn = document.getElementById('btn-switch-auth-mode');
const userAuthSubmitBtn = document.getElementById('btn-user-login-submit') as HTMLButtonElement | null;

function setAuthMode(mode: 'login' | 'register') {
  if (modeInput) modeInput.value = mode;
  const errorBox = document.getElementById('user-login-error');
  errorBox?.classList.add('hidden');

  if (mode === 'register') {
    tabRegister?.classList.add('bg-primary', 'text-primary-content');
    tabRegister?.classList.remove('bg-base-100', 'text-base-content');
    tabLogin?.classList.remove('bg-primary', 'text-primary-content');
    tabLogin?.classList.add('bg-base-100', 'text-base-content');
    registerFields?.classList.remove('hidden');
    if (modalTitle) modalTitle.textContent = 'Daftar Akun Baru';
    if (modalSubtitle) modalSubtitle.textContent = 'Daftar akun baru dengan email Anda untuk menyimpan katalog dan hak unduh PDF.';
    if (switchModeBtn) switchModeBtn.textContent = 'Sudah punya akun? Masuk';
    if (userAuthSubmitBtn) userAuthSubmitBtn.textContent = 'Daftar Akun Baru';
  } else {
    tabLogin?.classList.add('bg-primary', 'text-primary-content');
    tabLogin?.classList.remove('bg-base-100', 'text-base-content');
    tabRegister?.classList.remove('bg-primary', 'text-primary-content');
    tabRegister?.classList.add('bg-base-100', 'text-base-content');
    registerFields?.classList.add('hidden');
    if (modalTitle) modalTitle.textContent = 'Masuk ke Akun';
    if (modalSubtitle) modalSubtitle.textContent = 'Masuk dengan email & kata sandi Anda untuk melihat riwayat partitur PDF dan notifikasi.';
    if (switchModeBtn) switchModeBtn.textContent = 'Belum punya akun? Daftar';
    if (userAuthSubmitBtn) userAuthSubmitBtn.textContent = 'Masuk';
  }
}

tabLogin?.addEventListener('click', () => setAuthMode('login'));
tabRegister?.addEventListener('click', () => setAuthMode('register'));
switchModeBtn?.addEventListener('click', () => {
  setAuthMode(modeInput?.value === 'register' ? 'login' : 'register');
});

// Tangani form Masuk / Daftar Akun Pengguna ke Database (/api/user/auth)
const loginForm = document.getElementById('user-login-form') as HTMLFormElement | null;
loginForm?.addEventListener('submit', async (event) => {
  event.preventDefault();
  const errorBox = document.getElementById('user-login-error');
  errorBox?.classList.add('hidden');

  const formData = new FormData(loginForm);
  const email = String(formData.get('email') || '').trim();
  const password = String(formData.get('password') || '').trim();
  const name = String(formData.get('name') || '').trim();
  const role = String(formData.get('role') || '').trim() || 'Pencari Partitur';
  const mode = String(formData.get('mode') || 'login').trim();

  if (userAuthSubmitBtn) {
    userAuthSubmitBtn.disabled = true;
    userAuthSubmitBtn.textContent = 'Memproses...';
  }

  try {
    const res = await fetch('/api/user/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, name, role, mode }),
    });

    const data = (await res.json()) as {
      success?: boolean;
      error?: string;
      user?: StoredUser;
      notifications?: NotificationItem[];
      orders?: OrderHistoryItem[];
    };
    // #region agent log
    fetch('http://127.0.0.1:7299/ingest/ed36ad62-930f-43a9-9f04-6e7ded96d19c',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'8e093b'},body:JSON.stringify({sessionId:'8e093b',runId:'pre-fix',hypothesisId:'C',location:'src/scripts/ui-actions.ts:user-auth-submit',message:'client /api/user/auth response',data:{mode,status:res.status,ok:res.ok,success:Boolean(data.success),hasUser:Boolean(data.user),error:data.error||null,nameLen:name.length,emailLen:email.length,passwordLen:password.length},timestamp:Date.now()})}).catch(()=>{});
    // #endregion

    if (!res.ok || !data.success || !data.user) {
      if (errorBox) {
        errorBox.textContent = data.error || (mode === 'register' ? 'Gagal mendaftar akun pengguna.' : 'Gagal masuk akun pengguna.');
        errorBox.classList.remove('hidden');
      }
      return;
    }

    try {
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(data.user));
    } catch {
      // Abaikan jika storage diblokir
    }

    syncUserAccountUI();
    renderNotificationsList(data.notifications || [], data.orders || []);

    const dialog = document.getElementById('user-login-modal');
    if (dialog instanceof HTMLDialogElement) {
      dialog.close();
    }
  } catch {
    if (errorBox) {
      errorBox.textContent = 'Terjadi kesalahan jaringan saat menghubungi database.';
      errorBox.classList.remove('hidden');
    }
  } finally {
    if (userAuthSubmitBtn) {
      userAuthSubmitBtn.disabled = false;
      userAuthSubmitBtn.textContent = modeInput?.value === 'register' ? 'Daftar Akun Baru' : 'Masuk';
    }
  }
});

function closeRightColumn() {
  const rightCol = document.getElementById('desktop-right-column');
  const railSettingsBox = document.getElementById('rail-settings-icon-box');
  if (!rightCol) return;

  rightCol.classList.add('hidden');
  rightCol.classList.remove('flex', 'md:flex');
  railSettingsBox?.classList.remove('bg-primary', 'text-primary-content', 'border', 'border-ink');

  // Hapus sorotan kartu partitur aktif
  document.querySelectorAll<HTMLElement>('[data-score-card-frame]').forEach((frame) => {
    frame.classList.remove('bg-secondary', 'ring-2', 'ring-primary');
  });
}

function openScoreInRightPanel(data: {
  slug: string;
  title: string;
  composer: string;
  arranger?: string;
  season: string;
  category: string;
  format: string;
  keySignature: string;
  pageCount: number;
  priceFormatted: string;
  coverUrl?: string;
  description?: string;
}) {
  const rightCol = document.getElementById('desktop-right-column');
  const desktopInspector = document.getElementById('desktop-inspector-view');
  const desktopSettings = document.getElementById('desktop-settings-view');
  const railSettingsBox = document.getElementById('rail-settings-icon-box');

  if (!rightCol || !desktopInspector) return;

  // Tampilkan kolom kanan dan pastikan view inspector aktif
  rightCol.classList.remove('hidden');
  rightCol.classList.add('flex');
  desktopInspector.classList.remove('hidden');
  desktopInspector.classList.add('flex');
  if (desktopSettings) {
    desktopSettings.classList.add('hidden');
    desktopSettings.classList.remove('flex');
  }
  railSettingsBox?.classList.remove('bg-primary', 'text-primary-content', 'border', 'border-ink');

  // Perbarui isi partitur yang dibuka di panel kanan
  const titleEl = document.getElementById('inspector-score-title');
  const composerEl = document.getElementById('inspector-score-composer');
  const arrangerEl = document.getElementById('inspector-score-arranger');
  const coverEl = document.getElementById('inspector-score-cover') as HTMLImageElement | null;
  const coverFallbackEl = document.getElementById('inspector-cover-fallback');
  const sheetImgEl = document.getElementById('inspector-sheet-img') as HTMLImageElement | null;
  const sheetFallbackEl = document.getElementById('inspector-sheet-fallback');
  const sheetBadgeEl = document.getElementById('inspector-sheet-badge');
  const seasonEl = document.getElementById('inspector-score-season');
  const categoryEl = document.getElementById('inspector-score-category');
  const formatEl = document.getElementById('inspector-score-format');
  const keyEl = document.getElementById('inspector-score-key');
  const pagesEl = document.getElementById('inspector-score-pages');
  const priceEl = document.getElementById('inspector-score-price');
  const ctaTextEl = document.getElementById('inspector-cta-text');
  const descEl = document.getElementById('inspector-score-desc');

  const linkCover = document.getElementById('inspector-link-cover') as HTMLAnchorElement | null;
  const linkPreview = document.getElementById('inspector-link-preview') as HTMLAnchorElement | null;
  const linkBuy = document.getElementById('inspector-link-buy') as HTMLAnchorElement | null;
  const linkSheet = document.getElementById('inspector-sheet-link') as HTMLAnchorElement | null;
  const linkDownload = document.getElementById('inspector-link-download') as HTMLAnchorElement | null;
  const linkFullpage = document.getElementById('inspector-link-fullpage') as HTMLAnchorElement | null;
  const linkTrans = document.getElementById('inspector-link-transpose') as HTMLAnchorElement | null;

  if (titleEl) titleEl.textContent = data.title;
  if (composerEl) composerEl.textContent = data.composer;
  if (arrangerEl) arrangerEl.textContent = data.arranger || 'Aransemen Koor Liturgi';

  if (data.coverUrl) {
    if (coverEl) {
      coverEl.src = data.coverUrl;
      coverEl.classList.remove('hidden');
      coverEl.classList.add('block');
    }
    if (coverFallbackEl) {
      coverFallbackEl.classList.add('hidden');
      coverFallbackEl.classList.remove('flex');
    }
    if (sheetImgEl) {
      sheetImgEl.src = data.coverUrl;
      sheetImgEl.classList.remove('hidden');
      sheetImgEl.classList.add('block');
    }
    if (sheetFallbackEl) {
      sheetFallbackEl.classList.add('hidden');
      sheetFallbackEl.classList.remove('flex');
    }
  } else {
    if (coverEl) {
      coverEl.classList.add('hidden');
      coverEl.classList.remove('block');
    }
    if (coverFallbackEl) {
      coverFallbackEl.classList.remove('hidden');
      coverFallbackEl.classList.add('flex');
    }
    if (sheetImgEl) {
      sheetImgEl.classList.add('hidden');
      sheetImgEl.classList.remove('block');
    }
    if (sheetFallbackEl) {
      sheetFallbackEl.classList.remove('hidden');
      sheetFallbackEl.classList.add('flex');
    }
  }

  if (sheetBadgeEl) sheetBadgeEl.textContent = `${data.pageCount} Hlm • Kunci ${data.keySignature}`;
  if (seasonEl) seasonEl.textContent = `Masa ${data.season}`;
  if (categoryEl) categoryEl.textContent = data.category;
  if (formatEl) formatEl.textContent = data.format;
  if (keyEl) keyEl.textContent = `Kunci ${data.keySignature}`;
  if (pagesEl) pagesEl.textContent = `${data.pageCount} Halaman`;
  if (priceEl) priceEl.textContent = data.priceFormatted;
  if (ctaTextEl) ctaTextEl.textContent = `Beli / Unduh (${data.priceFormatted})`;
  if (descEl && data.description) descEl.textContent = data.description;

  const detailUrl = `/partitur/${data.slug}`;
  if (linkCover) linkCover.href = detailUrl;
  if (linkPreview) linkPreview.href = detailUrl;
  if (linkBuy) linkBuy.href = detailUrl;
  if (linkSheet) linkSheet.href = detailUrl;
  if (linkDownload) linkDownload.href = detailUrl;
  if (linkFullpage) linkFullpage.href = detailUrl;
  if (linkTrans) {
    linkTrans.href = `/jasa-tulis?ref=${encodeURIComponent(data.slug)}&key=${encodeURIComponent(data.keySignature)}`;
  }

  // Sorot kartu partitur yang sedang dibuka di sebelah kiri
  document.querySelectorAll<HTMLElement>('[data-score-card-frame]').forEach((frame) => {
    if (frame.dataset.scoreCardFrame === data.slug) {
      frame.classList.add('bg-secondary', 'ring-2', 'ring-primary');
    } else {
      frame.classList.remove('bg-secondary', 'ring-2', 'ring-primary');
    }
  });
}

function toggleSettingsPanel(forceOpen?: boolean) {
  const mobileDrawer = document.getElementById('mobile-settings-drawer');
  const rightCol = document.getElementById('desktop-right-column');
  const desktopInspector = document.getElementById('desktop-inspector-view');
  const desktopSettings = document.getElementById('desktop-settings-view');
  const railSettingsBox = document.getElementById('rail-settings-icon-box');

  // 1. Mobile Drawer (< 768px)
  if (mobileDrawer && window.innerWidth < 768) {
    const isHidden = mobileDrawer.classList.contains('hidden');
    const shouldOpen = forceOpen !== undefined ? forceOpen : isHidden;
    if (shouldOpen) {
      mobileDrawer.classList.remove('hidden');
      mobileDrawer.classList.add('flex');
    } else {
      mobileDrawer.classList.add('hidden');
      mobileDrawer.classList.remove('flex');
    }
    return;
  }

  // 2. Tablet & Desktop Right Column (>= 768px)
  if (!rightCol || !desktopSettings) return;

  const isColHidden = rightCol.classList.contains('hidden') && !rightCol.classList.contains('md:flex');
  const isSettingsVisible = !desktopSettings.classList.contains('hidden') && !isColHidden;
  const shouldShowSettings = forceOpen !== undefined ? forceOpen : !isSettingsVisible;

  if (shouldShowSettings) {
    rightCol.classList.remove('hidden');
    rightCol.classList.add('flex');
    if (desktopInspector) {
      desktopInspector.classList.add('hidden');
      desktopInspector.classList.remove('flex');
    }
    desktopSettings.classList.remove('hidden');
    desktopSettings.classList.add('flex');
    railSettingsBox?.classList.add('bg-primary', 'text-primary-content', 'border', 'border-ink');
  } else {
    const initiallyOpen = rightCol.dataset.initiallyOpen === 'true';
    desktopSettings.classList.add('hidden');
    desktopSettings.classList.remove('flex');
    railSettingsBox?.classList.remove('bg-primary', 'text-primary-content', 'border', 'border-ink');

    if (initiallyOpen && desktopInspector) {
      desktopInspector.classList.remove('hidden');
      desktopInspector.classList.add('flex');
    } else {
      rightCol.classList.add('hidden');
      rightCol.classList.remove('flex', 'md:flex');
    }
  }
}

document.addEventListener('click', (event) => {
  const target = event.target;
  if (!(target instanceof Element)) return;

  const el = target.closest<HTMLElement>(
    '[data-modal-open], [data-modal-close], [data-click-target], [data-reload], [data-settings-toggle], [data-settings-close], [data-inspector-close], [data-theme-toggle], [data-inspect-score], [data-user-logout]'
  );
  if (!el) return;

  const { modalOpen, modalClose, clickTarget, inspectScore } = el.dataset;

  if (modalOpen) {
    const dialog = document.getElementById(modalOpen);
    if (dialog instanceof HTMLDialogElement) dialog.showModal();
  } else if (modalClose) {
    const dialog = document.getElementById(modalClose);
    if (dialog instanceof HTMLDialogElement) dialog.close();
  } else if (clickTarget) {
    document.getElementById(clickTarget)?.click();
  } else if (el.hasAttribute('data-reload')) {
    window.location.reload();
  } else if (el.hasAttribute('data-user-logout')) {
    try {
      localStorage.removeItem(USER_STORAGE_KEY);
      fetch('/api/user/auth', { method: 'DELETE' }).catch(() => {});
    } catch {
      // Abaikan
    }
    syncUserAccountUI();
  } else if (el.hasAttribute('data-settings-toggle')) {
    toggleSettingsPanel();
  } else if (el.hasAttribute('data-settings-close')) {
    toggleSettingsPanel(false);
  } else if (el.hasAttribute('data-inspector-close')) {
    closeRightColumn();
  } else if (el.hasAttribute('data-theme-toggle')) {
    const current = document.documentElement.getAttribute('data-theme') || 'partiatur-light';
    const next = current === 'partiatur-dark' ? 'partiatur-light' : 'partiatur-dark';
    document.documentElement.setAttribute('data-theme', next);
    updateThemeLabel(next);
    try {
      localStorage.setItem('partiatur-theme', next);
    } catch {
      // Abaikan jika storage diblokir
    }
  } else if (inspectScore) {
    // Pada layar Tablet & Desktop (>= 768px), buka partitur langsung di panel sebelah kanan
    // agar pengguna bisa melihat partitur yang dibuka sambil mencari partitur lain di sebelah kiri.
    const mouseEvent = event as MouseEvent;
    const isModifierClick = mouseEvent.metaKey || mouseEvent.ctrlKey || mouseEvent.shiftKey || mouseEvent.altKey;
    const hasInspectorOnPage = Boolean(document.getElementById('desktop-inspector-view'));

    if (window.innerWidth >= 768 && hasInspectorOnPage && !isModifierClick) {
      event.preventDefault();
      try {
        const data = JSON.parse(inspectScore);
        openScoreInRightPanel(data);
      } catch {
        // Abaikan bila gagal parse
      }
    }
  }
});
