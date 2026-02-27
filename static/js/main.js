(function () {
  'use strict';

  const urlInput       = document.getElementById('youtubeUrl');
  const clearBtn       = document.getElementById('clearBtn');
  const generateBtn    = document.getElementById('generateBtn');
  const errorMsg       = document.getElementById('errorMsg');
  const resultSection  = document.getElementById('resultSection');
  const qrDisplay      = document.getElementById('qrDisplay');
  const urlChip        = document.getElementById('urlChip');
  const downloadSvgBtn = document.getElementById('downloadSvgBtn');
  const downloadPngBtn = document.getElementById('downloadPngBtn');
  const sharePngBtn    = document.getElementById('sharePngBtn');
  const newQrBtn       = document.getElementById('newQrBtn');
  const toast          = document.getElementById('toast');
  const examplePills   = document.querySelectorAll('.example-pill');

  let currentSvg = '', currentPngBase64 = '', currentUrl = '', toastTimer = null;

  function showError(msg) { errorMsg.textContent = msg; errorMsg.classList.add('visible'); }
  function clearError() { errorMsg.textContent = ''; errorMsg.classList.remove('visible'); }

  function showToast(msg, dur = 2600) {
    toast.textContent = msg;
    toast.classList.add('visible');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('visible'), dur);
  }

  function setLoading(s) { generateBtn.disabled = s; generateBtn.classList.toggle('loading', s); }

  function formatUrlChip(url) {
    try {
      const u = new URL(url);
      const p = u.pathname;
      return u.hostname + (p.length > 10 ? p.substring(0, 10) + '...' : p);
    } catch { return url.substring(0, 28) + '...'; }
  }

  function base64ToBlob(b64, mime) {
    const bytes = atob(b64), ab = new ArrayBuffer(bytes.length), ia = new Uint8Array(ab);
    for (let i = 0; i < bytes.length; i++) ia[i] = bytes.charCodeAt(i);
    return new Blob([ab], { type: mime });
  }

  function downloadBlob(blob, name) {
    const u = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = u; a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(u), 1000);
  }

  urlInput.addEventListener('input', () => {
    clearBtn.style.display = urlInput.value.trim() ? 'flex' : 'none';
    clearError();
  });

  urlInput.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); handleGenerate(); } });

  clearBtn.addEventListener('click', () => {
    urlInput.value = ''; clearBtn.style.display = 'none'; clearError(); urlInput.focus();
  });

  examplePills.forEach(p => p.addEventListener('click', () => {
    urlInput.value = p.dataset.url; clearBtn.style.display = 'flex'; clearError(); urlInput.focus();
  }));

  generateBtn.addEventListener('click', handleGenerate);

  async function handleGenerate() {
    const url = urlInput.value.trim();
    if (!url) { showError('Please enter a YouTube URL.'); urlInput.focus(); return; }
    clearError(); setLoading(true);
    try {
      const res = await fetch('/generate', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url }),
      });
      const data = await res.json();
      if (!data.success) { showError(data.error || 'Something went wrong.'); return; }
      currentSvg = data.svg; currentPngBase64 = data.png_base64; currentUrl = data.url;
      qrDisplay.innerHTML = data.svg;
      urlChip.textContent = formatUrlChip(data.url);
      resultSection.style.display = 'block';
      resultSection.classList.add('visible');
      setTimeout(() => resultSection.scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 80);
      showToast('QR Code generated!');
    } catch { showError('Network error. Please check your connection.'); }
    finally { setLoading(false); }
  }

  downloadSvgBtn.addEventListener('click', async () => {
    if (!currentUrl) return;
    downloadSvgBtn.disabled = true;
    try {
      const res = await fetch('/download/svg', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: currentUrl }),
      });
      if (!res.ok) throw new Error();
      downloadBlob(await res.blob(), 'QR-Tube-code.svg');
      showToast('SVG downloaded!');
    } catch { showToast('Download failed. Try again.'); }
    finally { downloadSvgBtn.disabled = false; }
  });

  downloadPngBtn.addEventListener('click', () => {
    if (!currentPngBase64) return;
    downloadBlob(base64ToBlob(currentPngBase64, 'image/png'), 'QR-Tube-code.png');
    showToast('PNG downloaded!');
  });

  // ── Universal Share ──────────────────────────────────────────────────────
  sharePngBtn.addEventListener('click', async () => {
    if (!currentPngBase64) return;
    const blob = base64ToBlob(currentPngBase64, 'image/png');

    // Tier 1 – Web Share API Level 2: share the PNG file (iOS Safari, Chrome Android, Ulaa, etc.)
    if (navigator.share) {
      const file = new File([blob], 'QR-Tube-code.png', { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        try {
          await navigator.share({ files: [file], title: 'QR-Tube QR Code', text: currentUrl });
          showToast('Shared!');
          return;
        } catch (err) {
          if (err.name === 'AbortError') return;
        }
      }

      // Tier 2 – Web Share API Level 1: share the URL (works on all mobile Chrome/Firefox)
      try {
        await navigator.share({ title: 'QR-Tube QR Code', url: currentUrl });
        showToast('Shared!');
        return;
      } catch (err) {
        if (err.name === 'AbortError') return;
      }
    }

    // Tier 3 – No native share (desktop browsers): open a custom share modal
    openShareModal(blob, currentUrl);
  });

  // ── Share Modal ──────────────────────────────────────────────────────────
  function openShareModal(blob, url) {
    // Remove any existing modal
    const existing = document.getElementById('shareModal');
    if (existing) existing.remove();

    const modal = document.createElement('div');
    modal.id = 'shareModal';
    modal.className = 'share-modal-overlay';
    modal.innerHTML = `
      <div class="share-modal" role="dialog" aria-modal="true" aria-label="Share QR Code">
        <div class="share-modal__header">
          <span class="share-modal__title">Share QR Code</span>
          <button class="share-modal__close" id="shareModalClose" aria-label="Close">
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
              <path d="M1 1l12 12M13 1L1 13" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
            </svg>
          </button>
        </div>
        <div class="share-modal__preview">
          <img id="shareModalImg" alt="QR Code preview" />
        </div>
        <div class="share-modal__actions">
          <button class="share-modal__btn" id="smCopyUrl">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <rect x="5" y="5" width="9" height="9" rx="2" stroke="currentColor" stroke-width="1.4"/>
              <path d="M11 5V3a2 2 0 00-2-2H3a2 2 0 00-2 2v6a2 2 0 002 2h2" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>
            </svg>
            Copy URL
          </button>
          <button class="share-modal__btn" id="smCopyImg">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <rect x="1" y="1" width="14" height="14" rx="2.5" stroke="currentColor" stroke-width="1.4"/>
              <circle cx="5.5" cy="5.5" r="1.5" stroke="currentColor" stroke-width="1.2"/>
              <path d="M1 11l4-3.5L8.5 11l3-2.5 3.5 3" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
            Copy Image
          </button>
          <button class="share-modal__btn share-modal__btn--primary" id="smDownload">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path d="M8 2v8M5 7l3 3 3-3" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
              <path d="M2 12h12" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
            </svg>
            Download PNG
          </button>
        </div>
        <div class="share-modal__url" id="smUrlDisplay"></div>
      </div>
    `;
    document.body.appendChild(modal);

    // Populate preview image
    const imgUrl = URL.createObjectURL(blob);
    const imgEl = document.getElementById('shareModalImg');
    imgEl.src = imgUrl;

    // Show URL
    const urlDisplay = document.getElementById('smUrlDisplay');
    urlDisplay.textContent = url;

    // Close handlers
    const closeModal = () => {
      modal.classList.remove('share-modal-overlay--visible');
      setTimeout(() => { modal.remove(); URL.revokeObjectURL(imgUrl); }, 280);
    };
    document.getElementById('shareModalClose').addEventListener('click', closeModal);
    modal.addEventListener('click', e => { if (e.target === modal) closeModal(); });
    document.addEventListener('keydown', function onEsc(e) {
      if (e.key === 'Escape') { closeModal(); document.removeEventListener('keydown', onEsc); }
    });

    // Copy URL
    document.getElementById('smCopyUrl').addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(url);
        showToast('URL copied!');
        closeModal();
      } catch {
        // Fallback for older browsers
        const ta = document.createElement('textarea');
        ta.value = url;
        ta.style.position = 'fixed'; ta.style.opacity = '0';
        document.body.appendChild(ta); ta.select();
        document.execCommand('copy');
        ta.remove();
        showToast('URL copied!');
        closeModal();
      }
    });

    // Copy Image
    document.getElementById('smCopyImg').addEventListener('click', async () => {
      try {
        if (navigator.clipboard && window.ClipboardItem) {
          const item = new ClipboardItem({ 'image/png': blob });
          await navigator.clipboard.write([item]);
          showToast('Image copied!');
          closeModal();
        } else {
          // Clipboard image API not supported — download instead
          downloadBlob(blob, 'QR-Tube-code.png');
          showToast('Saved as PNG (copy not supported in this browser)');
          closeModal();
        }
      } catch {
        downloadBlob(blob, 'QR-Tube-code.png');
        showToast('PNG downloaded!');
        closeModal();
      }
    });

    // Download
    document.getElementById('smDownload').addEventListener('click', () => {
      downloadBlob(blob, 'QR-Tube-code.png');
      showToast('PNG downloaded!');
      closeModal();
    });

    // Animate in
    requestAnimationFrame(() => modal.classList.add('share-modal-overlay--visible'));
  }

  newQrBtn.addEventListener('click', () => {
    resultSection.classList.remove('visible');
    setTimeout(() => { if (!resultSection.classList.contains('visible')) resultSection.style.display = 'none'; }, 350);
    urlInput.value = ''; clearBtn.style.display = 'none'; clearError();
    currentSvg = currentPngBase64 = currentUrl = '';
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setTimeout(() => urlInput.focus(), 100);
  });

  document.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'v' && document.activeElement !== urlInput) urlInput.focus();
  });
})();
