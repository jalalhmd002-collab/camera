/* الشريط الزمني للنشاط، معرض الصور، والالتقاط اليدوي والتلقائي */
(function () {
  const {
    video, flash, captureCanvas,
    timelineWrap, timelineSummary,
    gallery, countText, clearBtn, manualBtn,
    autoDownloadToggle, tgAutoToggle,
    modalBackdrop, modalImg, modalTitle
  } = SmartCam.dom;
  const captureCtx = captureCanvas.getContext('2d');
  const state = SmartCam.state;

  const EMPTY_GALLERY_HTML = '<div class="empty">لا توجد صور ملتقطة حتى الآن. عند رصد حركة ستظهر الصور هنا مع الوقت الدقيق ونسبة الحركة.</div>';

  function getMinuteKey(date) {
    const h = String(date.getHours()).padStart(2, '0');
    const m = String(date.getMinutes()).padStart(2, '0');
    return `${h}:${m}`;
  }

  function recordTimelineEvent() {
    const key = getMinuteKey(new Date());
    state.minuteBuckets[key] = (state.minuteBuckets[key] || 0) + 1;
    state.totalMotionEvents++;
    timelineSummary.textContent = `إجمالي الحركات المرصودة: ${state.totalMotionEvents}`;
    renderTimeline();
  }

  function renderTimeline() {
    const now = new Date();
    const labels = [];
    let maxVal = 1;

    for (let i = 11; i >= 0; i--) {
      const d = new Date(now.getTime() - i * 60000);
      const key = getMinuteKey(d);
      const count = state.minuteBuckets[key] || 0;
      if (count > maxVal) maxVal = count;
      labels.push({ key, count });
    }

    timelineWrap.innerHTML = labels.map(item => {
      const pct = item.count === 0 ? 4 : Math.max(14, Math.round((item.count / maxVal) * 100));
      const cls = item.count === 0 ? '' : (item.count >= maxVal && item.count >= 3 ? 'hot' : 'has-data');
      return `
        <div class="bar-col" title="${item.key} • ${item.count} حركة">
          <div class="bar-track">
            <div class="bar-fill ${cls}" style="height: ${pct}%;"></div>
          </div>
          <span class="bar-label">${item.key}</span>
        </div>
      `;
    }).join('');
  }

  function takeSnapshot(reason, isMotion) {
    if (!video.videoWidth || !video.videoHeight) return;

    captureCanvas.width = video.videoWidth;
    captureCanvas.height = video.videoHeight;

    captureCtx.save();
    if (state.facingMode === 'user') {
      captureCtx.translate(captureCanvas.width, 0);
      captureCtx.scale(-1, 1);
    }
    captureCtx.drawImage(video, 0, 0, captureCanvas.width, captureCanvas.height);
    captureCtx.restore();

    const dataUrl = captureCanvas.toDataURL('image/jpeg', 0.88);
    const now = new Date();
    const timeStr = now.toLocaleTimeString('en-GB', { hour12: false });
    const fileName = `motion-${timeStr.replace(/:/g, '-')}.jpg`;

    flash.classList.add('show');
    setTimeout(() => flash.classList.remove('show'), 140);

    if (isMotion) recordTimelineEvent();

    if (state.shotsCount === 0) gallery.innerHTML = '';
    state.shotsCount++;
    countText.textContent = String(state.shotsCount);
    clearBtn.disabled = false;

    const card = document.createElement('div');
    card.className = 'shot-card';

    const thumb = document.createElement('div');
    thumb.className = 'shot-thumb';
    thumb.innerHTML = `<img src="${dataUrl}" alt="${reason}" /><span class="shot-badge">${reason}</span>`;
    thumb.addEventListener('click', () => {
      modalImg.src = dataUrl;
      modalTitle.textContent = `${timeStr} • ${reason}`;
      modalBackdrop.classList.add('open');
    });

    const meta = document.createElement('div');
    meta.className = 'shot-meta';
    meta.innerHTML = `<span>${timeStr}</span>`;

    const actions = document.createElement('div');
    actions.className = 'shot-actions';

    const dl = document.createElement('a');
    dl.className = 'icon-btn dl';
    dl.href = dataUrl;
    dl.download = fileName;
    dl.title = 'حفظ الصورة';
    dl.innerHTML = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>';

    const del = document.createElement('button');
    del.type = 'button';
    del.className = 'icon-btn del';
    del.title = 'حذف الصورة';
    del.innerHTML = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/></svg>';
    del.addEventListener('click', () => {
      card.remove();
      state.shotsCount = Math.max(0, state.shotsCount - 1);
      countText.textContent = String(state.shotsCount);
      if (state.shotsCount === 0) {
        gallery.innerHTML = EMPTY_GALLERY_HTML;
        clearBtn.disabled = true;
      }
    });

    actions.appendChild(dl);
    actions.appendChild(del);
    meta.appendChild(actions);
    card.appendChild(thumb);
    card.appendChild(meta);
    gallery.prepend(card);

    if (autoDownloadToggle.checked) {
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = fileName;
      a.click();
    }

    if (tgAutoToggle.checked && SmartCam.sendToTelegram) {
      captureCanvas.toBlob(blob => {
        if (blob) SmartCam.sendToTelegram(blob, `رصد حركة: ${reason} — الساعة ${timeStr}`);
      }, 'image/jpeg', 0.85);
    }
  }

  manualBtn.addEventListener('click', () => takeSnapshot('يدوي', false));

  clearBtn.addEventListener('click', () => {
    state.shotsCount = 0;
    countText.textContent = '0';
    gallery.innerHTML = EMPTY_GALLERY_HTML;
    clearBtn.disabled = true;
  });

  renderTimeline();
  setInterval(renderTimeline, 30000);

  SmartCam.takeSnapshot = takeSnapshot;
})();
