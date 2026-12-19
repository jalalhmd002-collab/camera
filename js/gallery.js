/* معرض الصور والالتقاط (تسمية الصور بالتاريخ والساعة) */
(function () {
  const {
    video, flash, captureCanvas,
    gallery, countText, clearBtn, manualBtn,
    autoDownloadToggle, tgAutoToggle,
    modalBackdrop, modalImg, modalTitle
  } = SmartCam.dom;
  const captureCtx = captureCanvas.getContext('2d');
  const state = SmartCam.state;

  const EMPTY_GALLERY_HTML = '<div class="empty">لا توجد صور</div>';

  function pad(n) {
    return String(n).padStart(2, '0');
  }

  function formatStamp(date) {
    const datePart = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
    const timePart = `${pad(date.getHours())}-${pad(date.getMinutes())}-${pad(date.getSeconds())}`;
    const displayTime = `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
    return {
      fileName: `${datePart}_${timePart}.jpg`,
      display: `${datePart} ${displayTime}`
    };
  }

  function takeSnapshot(reason) {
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
    const stamp = formatStamp(new Date());

    flash.classList.add('show');
    setTimeout(() => flash.classList.remove('show'), 140);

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
      modalTitle.textContent = `${stamp.display} • ${reason}`;
      modalBackdrop.classList.add('open');
    });

    const meta = document.createElement('div');
    meta.className = 'shot-meta';
    meta.innerHTML = `<span class="shot-time">${stamp.display}</span>`;

    const actions = document.createElement('div');
    actions.className = 'shot-actions';

    const dl = document.createElement('a');
    dl.className = 'icon-btn dl';
    dl.href = dataUrl;
    dl.download = stamp.fileName;
    dl.title = 'حفظ';
    dl.innerHTML = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>';

    const del = document.createElement('button');
    del.type = 'button';
    del.className = 'icon-btn del';
    del.title = 'حذف';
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
      a.download = stamp.fileName;
      a.click();
    }

    if (tgAutoToggle.checked && SmartCam.sendToTelegram) {
      captureCanvas.toBlob((blob) => {
        if (blob) SmartCam.sendToTelegram(blob, `${reason} • ${stamp.display}`);
      }, 'image/jpeg', 0.85);
    }
  }

  manualBtn.addEventListener('click', () => takeSnapshot('يدوي'));

  clearBtn.addEventListener('click', () => {
    state.shotsCount = 0;
    countText.textContent = '0';
    gallery.innerHTML = EMPTY_GALLERY_HTML;
    clearBtn.disabled = true;
  });

  SmartCam.takeSnapshot = takeSnapshot;
})();
