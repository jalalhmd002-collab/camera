/* العناصر المشتركة، الحالة العامة، القائمة المنسدلة، التنبيهات، الوضع الداكن، والمعاينة */
window.SmartCam = window.SmartCam || {};

SmartCam.dom = {
  video: document.getElementById('video'),
  zoneOverlay: document.getElementById('zoneOverlay'),
  zoneHint: document.getElementById('zoneHint'),
  zoneScopeLabel: document.getElementById('zoneScopeLabel'),
  placeholder: document.getElementById('placeholder'),
  flash: document.getElementById('flash'),
  alertBox: document.getElementById('alertBox'),
  alertText: document.getElementById('alertText'),

  menuToggleBtn: document.getElementById('menuToggleBtn'),
  menuCloseBtn: document.getElementById('menuCloseBtn'),
  settingsMenu: document.getElementById('settingsMenu'),

  statusBadge: document.getElementById('statusBadge'),
  statusText: document.getElementById('statusText'),
  blackScreenToggle: document.getElementById('blackScreenToggle'),
  blackScreenOverlay: document.getElementById('blackScreenOverlay'),
  blackHint: document.getElementById('blackHint'),
  meterFill: document.getElementById('meterFill'),
  motionValue: document.getElementById('motionValue'),
  thresholdMarker: document.getElementById('thresholdMarker'),
  thresholdReadout: document.getElementById('thresholdReadout'),

  startBtn: document.getElementById('startBtn'),
  stopBtn: document.getElementById('stopBtn'),
  switchCamBtn: document.getElementById('switchCamBtn'),
  switchCamText: document.getElementById('switchCamText'),
  manualBtn: document.getElementById('manualBtn'),
  drawZoneBtn: document.getElementById('drawZoneBtn'),
  clearZoneBtn: document.getElementById('clearZoneBtn'),
  clearBtn: document.getElementById('clearBtn'),
  themeToggle: document.getElementById('themeToggle'),
  themeText: document.getElementById('themeText'),
  themeIcon: document.getElementById('themeIcon'),
  installBtn: document.getElementById('installBtn'),
  updateBanner: document.getElementById('updateBanner'),
  updateNowBtn: document.getElementById('updateNowBtn'),
  updateDismissBtn: document.getElementById('updateDismissBtn'),

  thresholdRange: document.getElementById('thresholdRange'),
  thresholdVal: document.getElementById('thresholdVal'),
  cooldownRange: document.getElementById('cooldownRange'),
  cooldownVal: document.getElementById('cooldownVal'),
  autoCaptureToggle: document.getElementById('autoCaptureToggle'),
  autoDownloadToggle: document.getElementById('autoDownloadToggle'),

  tgToken: document.getElementById('tgToken'),
  tgChatId: document.getElementById('tgChatId'),
  tgAutoToggle: document.getElementById('tgAutoToggle'),
  tgTestBtn: document.getElementById('tgTestBtn'),
  tgSaveHint: document.getElementById('tgSaveHint'),

  gallery: document.getElementById('gallery'),
  countText: document.getElementById('countText'),

  modalBackdrop: document.getElementById('modalBackdrop'),
  modalImg: document.getElementById('modalImg'),
  modalTitle: document.getElementById('modalTitle'),
  modalClose: document.getElementById('modalClose'),

  motionCanvas: document.getElementById('motionCanvas'),
  captureCanvas: document.getElementById('captureCanvas')
};

SmartCam.state = {
  stream: null,
  loopTimer: null,
  prevFrame: null,
  lastCaptureTime: 0,
  shotsCount: 0,
  isDrawMode: false,
  isDragging: false,
  dragStart: null,
  detectionZone: null, // { x, y, w, h }
  facingMode: 'environment' // 'environment' (خلفية) أو 'user' (أمامية)
};

// التحكم بالقائمة المنسدلة (تخرج من أيقونة الكاميرا)
function setMenuOpen(open) {
  const { settingsMenu, menuToggleBtn } = SmartCam.dom;
  if (!settingsMenu || !menuToggleBtn) return;
  settingsMenu.classList.toggle('open', open);
  menuToggleBtn.setAttribute('aria-expanded', String(open));
  settingsMenu.setAttribute('aria-hidden', String(!open));
}

SmartCam.closeMenu = () => setMenuOpen(false);

if (SmartCam.dom.menuToggleBtn) {
  SmartCam.dom.menuToggleBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    const isOpen = SmartCam.dom.settingsMenu.classList.contains('open');
    setMenuOpen(!isOpen);
  });
}

if (SmartCam.dom.menuCloseBtn) {
  SmartCam.dom.menuCloseBtn.addEventListener('click', () => setMenuOpen(false));
}

document.addEventListener('click', (e) => {
  const { settingsMenu, menuToggleBtn } = SmartCam.dom;
  if (!settingsMenu || !settingsMenu.classList.contains('open')) return;
  if (!settingsMenu.contains(e.target) && !menuToggleBtn.contains(e.target)) {
    setMenuOpen(false);
  }
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    setMenuOpen(false);
    SmartCam.dom.modalBackdrop.classList.remove('open');
  }
});

// منع إطفاء الشاشة تلقائياً (Wake Lock) + وضع الشاشة السوداء
(function () {
  let wakeLock = null;
  let hintTimer = null;
  let lastTapTime = 0;

  async function requestWakeLock() {
    if (!('wakeLock' in navigator)) return;
    try {
      if (wakeLock) return;
      wakeLock = await navigator.wakeLock.request('screen');
      wakeLock.addEventListener('release', () => {
        wakeLock = null;
      });
    } catch (err) {
      // قد يرفض المتصفح إذا كانت البطارية منخفضة أو الصفحة غير مرئية
    }
  }

  async function releaseWakeLock() {
    if (!wakeLock) return;
    try {
      await wakeLock.release();
    } catch (err) {
      // تجاهل خطأ التحرير
    }
    wakeLock = null;
  }

  SmartCam.requestWakeLock = requestWakeLock;
  SmartCam.releaseWakeLock = releaseWakeLock;

  document.addEventListener('visibilitychange', () => {
    const isBlack = SmartCam.dom.blackScreenToggle && SmartCam.dom.blackScreenToggle.checked;
    if (document.visibilityState === 'visible' && (SmartCam.state.stream || isBlack)) {
      requestWakeLock();
    }
  });

  const { blackScreenToggle, blackScreenOverlay, blackHint } = SmartCam.dom;
  if (!blackScreenToggle || !blackScreenOverlay) return;

  function showHintBriefly() {
    if (!blackHint) return;
    blackHint.classList.add('show');
    if (hintTimer) clearTimeout(hintTimer);
    hintTimer = setTimeout(() => blackHint.classList.remove('show'), 2200);
  }

  function setBlackScreen(active) {
    blackScreenToggle.checked = active;
    blackScreenOverlay.classList.toggle('open', active);
    blackScreenOverlay.setAttribute('aria-hidden', String(!active));
    if (active) {
      requestWakeLock();
      showHintBriefly();
    } else if (!SmartCam.state.stream) {
      releaseWakeLock();
    }
  }

  blackScreenToggle.addEventListener('change', () => {
    setBlackScreen(blackScreenToggle.checked);
  });

  // ضغطتين (Mouse أو Touch) للخروج من الشاشة السوداء، وضغطة واحدة لإظهار التلميح
  blackScreenOverlay.addEventListener('dblclick', () => setBlackScreen(false));
  blackScreenOverlay.addEventListener('touchend', (e) => {
    const now = Date.now();
    if (now - lastTapTime < 320) {
      e.preventDefault();
      setBlackScreen(false);
    } else {
      showHintBriefly();
    }
    lastTapTime = now;
  });
})();

SmartCam.showAlert = function showAlert(msg, type = 'error') {
  const { alertText, alertBox } = SmartCam.dom;
  alertText.textContent = msg;
  alertBox.className = `alert-box show ${type === 'success' ? 'alert-success' : 'alert-error'}`;
  if (type === 'success') {
    setTimeout(() => alertBox.classList.remove('show'), 3000);
  }
};

SmartCam.hideAlert = function hideAlert() {
  SmartCam.dom.alertBox.classList.remove('show');
};

SmartCam.setStatus = function setStatus(cls, text) {
  SmartCam.dom.statusBadge.className = `status-badge ${cls}`.trim();
  SmartCam.dom.statusText.textContent = text;
};

// تحديث واجهة الحساسية والفاصل الزمني
function updateThresholdUI() {
  const val = SmartCam.dom.thresholdRange.value;
  SmartCam.dom.thresholdVal.textContent = `${val}%`;
  SmartCam.dom.thresholdReadout.textContent = `الحد: ${val}%`;
  SmartCam.dom.thresholdMarker.style.right = `${val}%`;
}

SmartCam.dom.thresholdRange.addEventListener('input', updateThresholdUI);
updateThresholdUI();

SmartCam.dom.cooldownRange.addEventListener('input', () => {
  SmartCam.dom.cooldownVal.textContent = `${SmartCam.dom.cooldownRange.value}s`;
});

// تبديل الوضع الفاتح / الداكن
SmartCam.dom.themeToggle.addEventListener('click', () => {
  const isDark = document.body.classList.toggle('dark');
  SmartCam.dom.themeText.textContent = isDark ? 'الوضع الفاتح' : 'الوضع الداكن';
  SmartCam.dom.themeIcon.innerHTML = isDark
    ? '<circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>'
    : '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>';
});

// إغلاق نافذة معاينة الصورة
SmartCam.dom.modalClose.addEventListener('click', () => {
  SmartCam.dom.modalBackdrop.classList.remove('open');
});
SmartCam.dom.modalBackdrop.addEventListener('click', (e) => {
  if (e.target === SmartCam.dom.modalBackdrop) {
    SmartCam.dom.modalBackdrop.classList.remove('open');
  }
});
