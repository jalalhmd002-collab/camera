/* العناصر المشتركة، الحالة العامة، التنبيهات، الوضع الداكن، ومعاينة الصور */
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

  statusBadge: document.getElementById('statusBadge'),
  statusText: document.getElementById('statusText'),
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

  timelineWrap: document.getElementById('timelineWrap'),
  timelineSummary: document.getElementById('timelineSummary'),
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
  totalMotionEvents: 0,
  minuteBuckets: {},
  isDrawMode: false,
  isDragging: false,
  dragStart: null,
  detectionZone: null, // { x, y, w, h }
  facingMode: 'environment' // 'environment' (خلفية) أو 'user' (أمامية)
};

SmartCam.showAlert = function showAlert(msg, type = 'error') {
  const { alertText, alertBox } = SmartCam.dom;
  alertText.textContent = msg;
  alertBox.className = `alert-box show ${type === 'success' ? 'alert-success' : 'alert-error'}`;
  if (type === 'success') {
    setTimeout(() => alertBox.classList.remove('show'), 3500);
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
SmartCam.dom.modalBackdrop.addEventListener('click', e => {
  if (e.target === SmartCam.dom.modalBackdrop) {
    SmartCam.dom.modalBackdrop.classList.remove('open');
  }
});
