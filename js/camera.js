/* تشغيل وإيقاف وتبديل الكاميرا (أمامية / خلفية) وحلقة تحليل الحركة */
(function () {
  const {
    video, placeholder, motionCanvas,
    startBtn, stopBtn, switchCamBtn, switchCamText, manualBtn, drawZoneBtn,
    meterFill, motionValue, thresholdRange, cooldownRange, autoCaptureToggle
  } = SmartCam.dom;
  const motionCtx = motionCanvas.getContext('2d', { willReadFrequently: true });
  const state = SmartCam.state;

  function applyMirrorUI() {
    const isFront = state.facingMode === 'user';
    video.classList.toggle('is-mirrored', isFront);
    if (switchCamText) {
      switchCamText.textContent = isFront ? 'خلفية' : 'أمامية';
    }
  }
  applyMirrorUI();

  function analyzeFrame() {
    if (!video.videoWidth || !video.videoHeight) return;

    // عكس الفيديو أفقياً فقط عند استخدام الكاميرا الأمامية ليطابق العرض والمنطقة المرسومة
    motionCtx.save();
    if (state.facingMode === 'user') {
      motionCtx.translate(motionCanvas.width, 0);
      motionCtx.scale(-1, 1);
    }
    motionCtx.drawImage(video, 0, 0, motionCanvas.width, motionCanvas.height);
    motionCtx.restore();

    const current = motionCtx.getImageData(0, 0, motionCanvas.width, motionCanvas.height).data;

    if (!state.prevFrame) {
      state.prevFrame = new Uint8ClampedArray(current);
      return;
    }

    const cw = motionCanvas.width;
    const ch = motionCanvas.height;
    const zone = state.detectionZone;

    const x0 = zone ? Math.floor(zone.x * cw) : 0;
    const y0 = zone ? Math.floor(zone.y * ch) : 0;
    const x1 = zone ? Math.ceil((zone.x + zone.w) * cw) : cw;
    const y1 = zone ? Math.ceil((zone.y + zone.h) * ch) : ch;

    let changedPixels = 0;
    let totalPixels = 0;
    const pixelDiffThreshold = 28 * 3;

    for (let y = y0; y < y1; y++) {
      for (let x = x0; x < x1; x++) {
        const i = (y * cw + x) * 4;
        const diff =
          Math.abs(current[i] - state.prevFrame[i]) +
          Math.abs(current[i + 1] - state.prevFrame[i + 1]) +
          Math.abs(current[i + 2] - state.prevFrame[i + 2]);

        totalPixels++;
        if (diff > pixelDiffThreshold) {
          changedPixels++;
        }
      }
    }

    state.prevFrame.set(current);
    if (totalPixels === 0) return;

    const percent = Math.min(100, Math.round((changedPixels / totalPixels) * 100));
    meterFill.style.width = `${percent}%`;
    motionValue.textContent = `${percent}%`;

    const threshold = Number(thresholdRange.value);
    const cooldownMs = Number(cooldownRange.value) * 1000;
    const now = Date.now();

    if (percent >= threshold) {
      meterFill.style.background = '#DC2626';
      SmartCam.setStatus('motion', 'حركة!');
      if (autoCaptureToggle.checked && (now - state.lastCaptureTime) >= cooldownMs) {
        state.lastCaptureTime = now;
        SmartCam.takeSnapshot(`حركة ${percent}%`, true);
      }
    } else {
      meterFill.style.background = '#2563EB';
      SmartCam.setStatus('active', 'تعمل');
    }
  }

  function stopTracks() {
    if (state.stream) {
      state.stream.getTracks().forEach(track => track.stop());
      state.stream = null;
    }
  }

  async function requestStream(mode) {
    try {
      return await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: mode },
          width: { ideal: 1280 },
          height: { ideal: 720 }
        },
        audio: false
      });
    } catch (err) {
      // احتياط في حال الجهاز لا يدعم facingMode المحدد (مثل كاميرا واحدة على حاسوب)
      return await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false
      });
    }
  }

  function detectActiveFacingMode(stream, fallbackMode) {
    const track = stream && stream.getVideoTracks ? stream.getVideoTracks()[0] : null;
    if (track && track.getSettings) {
      const fm = track.getSettings().facingMode;
      if (fm === 'user' || fm === 'environment') return fm;
    }
    return fallbackMode;
  }

  async function startCamera(requestedMode) {
    SmartCam.hideAlert();
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('المتصفح الحالي لا يدعم الوصول إلى الكاميرا.');
      }
      stopTracks();
      const targetMode = requestedMode || state.facingMode;
      const newStream = await requestStream(targetMode);
      state.stream = newStream;
      state.facingMode = detectActiveFacingMode(newStream, targetMode);
      applyMirrorUI();

      video.srcObject = newStream;
      placeholder.style.display = 'none';
      startBtn.disabled = true;
      stopBtn.disabled = false;
      manualBtn.disabled = false;
      drawZoneBtn.disabled = false;
      state.prevFrame = null;
      SmartCam.resizeOverlay();
      SmartCam.setStatus('active', 'تعمل');
      if (SmartCam.requestWakeLock) SmartCam.requestWakeLock();
      if (state.loopTimer) clearInterval(state.loopTimer);
      state.loopTimer = setInterval(analyzeFrame, 150);
    } catch (err) {
      SmartCam.showAlert('تعذر الوصول للكاميرا');
      SmartCam.setStatus('', 'متوقفة');
    if (SmartCam.releaseWakeLock && !(SmartCam.dom.blackScreenToggle && SmartCam.dom.blackScreenToggle.checked)) {
      SmartCam.releaseWakeLock();
    }
    }
  }

  function stopCamera() {
    if (state.loopTimer) clearInterval(state.loopTimer);
    state.loopTimer = null;
    stopTracks();
    video.srcObject = null;
    placeholder.style.display = 'flex';
    startBtn.disabled = false;
    stopBtn.disabled = true;
    manualBtn.disabled = true;
    drawZoneBtn.disabled = true;
    SmartCam.exitDrawMode();
    state.prevFrame = null;
    meterFill.style.width = '0%';
    motionValue.textContent = '0%';
    SmartCam.setStatus('', 'متوقفة');
    if (SmartCam.releaseWakeLock && !(SmartCam.dom.blackScreenToggle && SmartCam.dom.blackScreenToggle.checked)) {
      SmartCam.releaseWakeLock();
    }
  }

  startBtn.addEventListener('click', () => startCamera(state.facingMode));
  stopBtn.addEventListener('click', stopCamera);

  if (switchCamBtn) {
    switchCamBtn.addEventListener('click', async () => {
      const nextMode = state.facingMode === 'environment' ? 'user' : 'environment';
      if (state.stream) {
        switchCamBtn.disabled = true;
        await startCamera(nextMode);
        switchCamBtn.disabled = false;
      } else {
        state.facingMode = nextMode;
        applyMirrorUI();
        SmartCam.showAlert(nextMode === 'user' ? 'أمامية' : 'خلفية', 'success');
      }
    });
  }
})();
