/* رسم ومسح منطقة الكشف المخصصة فوق الفيديو */
(function () {
  const { zoneOverlay, zoneHint, zoneScopeLabel, drawZoneBtn, clearZoneBtn } = SmartCam.dom;
  const zoneCtx = zoneOverlay.getContext('2d');
  const state = SmartCam.state;

  function resizeOverlay() {
    const rect = zoneOverlay.getBoundingClientRect();
    zoneOverlay.width = Math.max(1, Math.round(rect.width));
    zoneOverlay.height = Math.max(1, Math.round(rect.height));
    renderZoneOverlay();
  }

  function renderZoneOverlay() {
    zoneCtx.clearRect(0, 0, zoneOverlay.width, zoneOverlay.height);
    if (!state.detectionZone) return;

    const x = state.detectionZone.x * zoneOverlay.width;
    const y = state.detectionZone.y * zoneOverlay.height;
    const w = state.detectionZone.w * zoneOverlay.width;
    const h = state.detectionZone.h * zoneOverlay.height;

    zoneCtx.fillStyle = 'rgba(37, 99, 235, 0.22)';
    zoneCtx.fillRect(x, y, w, h);

    zoneCtx.strokeStyle = '#2563EB';
    zoneCtx.lineWidth = 2.5;
    zoneCtx.setLineDash([6, 4]);
    zoneCtx.strokeRect(x, y, w, h);
    zoneCtx.setLineDash([]);
  }

  function exitDrawMode() {
    state.isDrawMode = false;
    zoneOverlay.classList.remove('drawing');
    zoneHint.classList.remove('show');
    drawZoneBtn.classList.remove('btn-outline-active');
  }

  function getPointerPos(e) {
    const rect = zoneOverlay.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    return {
      x: Math.max(0, Math.min(1, (clientX - rect.left) / rect.width)),
      y: Math.max(0, Math.min(1, (clientY - rect.top) / rect.height))
    };
  }

  function startDraw(e) {
    if (!state.isDrawMode) return;
    e.preventDefault();
    resizeOverlay();
    state.isDragging = true;
    state.dragStart = getPointerPos(e);
    state.detectionZone = { x: state.dragStart.x, y: state.dragStart.y, w: 0, h: 0 };
  }

  function moveDraw(e) {
    if (!state.isDragging || !state.dragStart) return;
    e.preventDefault();
    const p = getPointerPos(e);
    state.detectionZone = {
      x: Math.min(state.dragStart.x, p.x),
      y: Math.min(state.dragStart.y, p.y),
      w: Math.abs(p.x - state.dragStart.x),
      h: Math.abs(p.y - state.dragStart.y)
    };
    renderZoneOverlay();
  }

  function endDraw() {
    if (!state.isDragging) return;
    state.isDragging = false;
    if (state.detectionZone && (state.detectionZone.w < 0.04 || state.detectionZone.h < 0.04)) {
      state.detectionZone = null;
      zoneScopeLabel.textContent = 'مستوى الحركة الحي (الشاشة كاملة)';
      clearZoneBtn.disabled = true;
    } else if (state.detectionZone) {
      zoneScopeLabel.textContent = 'مستوى الحركة الحي (داخل المنطقة المحددة)';
      clearZoneBtn.disabled = false;
      exitDrawMode();
      state.prevFrame = null;
    }
    renderZoneOverlay();
  }

  drawZoneBtn.addEventListener('click', () => {
    state.isDrawMode = !state.isDrawMode;
    zoneOverlay.classList.toggle('drawing', state.isDrawMode);
    zoneHint.classList.toggle('show', state.isDrawMode);
    drawZoneBtn.classList.toggle('btn-outline-active', state.isDrawMode);
    resizeOverlay();
  });

  clearZoneBtn.addEventListener('click', () => {
    state.detectionZone = null;
    exitDrawMode();
    clearZoneBtn.disabled = true;
    zoneScopeLabel.textContent = 'مستوى الحركة الحي (الشاشة كاملة)';
    state.prevFrame = null;
    renderZoneOverlay();
  });

  window.addEventListener('resize', resizeOverlay);
  zoneOverlay.addEventListener('mousedown', startDraw);
  zoneOverlay.addEventListener('mousemove', moveDraw);
  window.addEventListener('mouseup', endDraw);
  zoneOverlay.addEventListener('touchstart', startDraw, { passive: false });
  zoneOverlay.addEventListener('touchmove', moveDraw, { passive: false });
  window.addEventListener('touchend', endDraw);

  SmartCam.resizeOverlay = resizeOverlay;
  SmartCam.exitDrawMode = exitDrawMode;
})();
