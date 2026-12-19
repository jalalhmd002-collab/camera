/* حفظ واستعادة إعدادات تليجرام في المتصفح وإرسال التنبيهات والصور */
(function () {
  const { tgToken, tgChatId, tgAutoToggle, tgTestBtn, tgSaveHint } = SmartCam.dom;
  const TG_STORAGE_KEY = 'smart_cam_telegram_settings';

  function loadTelegramSettings() {
    try {
      const raw = localStorage.getItem(TG_STORAGE_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw);
      if (typeof saved.token === 'string') tgToken.value = saved.token;
      if (typeof saved.chatId === 'string') tgChatId.value = saved.chatId;
      if (typeof saved.autoSend === 'boolean') tgAutoToggle.checked = saved.autoSend;
      if (saved.token && saved.chatId) {
        tgSaveHint.textContent = 'تمت استعادة بيانات تليجرام المحفوظة محلياً.';
        tgSaveHint.style.display = 'block';
      }
    } catch (err) {
      // تجاهل خطأ القراءة من التخزين المحلي
    }
  }

  function saveTelegramSettings() {
    try {
      const token = tgToken.value.trim();
      const chatId = tgChatId.value.trim();
      localStorage.setItem(TG_STORAGE_KEY, JSON.stringify({
        token,
        chatId,
        autoSend: tgAutoToggle.checked
      }));
      tgSaveHint.textContent = (token || chatId)
        ? 'تم حفظ الإعدادات تلقائياً في هذا المتصفح.'
        : '';
      tgSaveHint.style.display = tgSaveHint.textContent ? 'block' : 'none';
    } catch (err) {
      // تجاهل خطأ الكتابة في التخزين المحلي
    }
  }

  async function sendToTelegram(blob, caption) {
    const token = tgToken.value.trim();
    const chatId = tgChatId.value.trim();
    if (!token || !chatId) return;

    const formData = new FormData();
    formData.append('chat_id', chatId);
    formData.append('caption', caption);
    formData.append('photo', blob, 'motion.jpg');

    try {
      const res = await fetch(`https://api.telegram.org/bot${token}/sendPhoto`, {
        method: 'POST',
        body: formData
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || (data && data.ok === false)) {
        const reason = data && data.description ? ` (${data.description})` : '';
        throw new Error(`فشل الإرسال إلى Telegram${reason}`);
      }
    } catch (err) {
      const detail = err && err.message && err.message.startsWith('فشل')
        ? err.message
        : 'تعذر إرسال الصورة إلى Telegram. تحقق من Bot Token و Chat ID والاتصال بالإنترنت.';
      SmartCam.showAlert(detail);
    }
  }

  tgTestBtn.addEventListener('click', async () => {
    const token = tgToken.value.trim();
    const chatId = tgChatId.value.trim();
    if (!token || !chatId) {
      SmartCam.showAlert('أدخل Bot Token و Chat ID أولاً.');
      return;
    }
    saveTelegramSettings();
    const originalHtml = tgTestBtn.innerHTML;
    tgTestBtn.disabled = true;
    tgTestBtn.textContent = 'جاري اختبار الاتصال...';
    try {
      const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: chatId,
          text: 'تم ربط كاميرا رصد الحركة الذكية بنجاح!'
        })
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || (data && data.ok === false)) {
        const reason = data && data.description ? ` (${data.description})` : '';
        throw new Error(`فشل اختبار الاتصال بـ Telegram${reason}`);
      }
      SmartCam.showAlert('تم إرسال رسالة الاختبار إلى Telegram بنجاح.', 'success');
    } catch (err) {
      const detail = err && err.message && err.message.startsWith('فشل')
        ? err.message
        : 'فشل اختبار الاتصال بـ Telegram. تأكد من صحة البيانات والاتصال بالإنترنت.';
      SmartCam.showAlert(detail);
    } finally {
      tgTestBtn.disabled = false;
      tgTestBtn.innerHTML = originalHtml;
    }
  });

  tgToken.addEventListener('input', saveTelegramSettings);
  tgChatId.addEventListener('input', saveTelegramSettings);
  tgAutoToggle.addEventListener('change', saveTelegramSettings);
  loadTelegramSettings();

  SmartCam.sendToTelegram = sendToTelegram;
})();
