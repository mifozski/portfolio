// Photo modal functionality
const photoModal = document.getElementById('photo-modal');
const photoModalFrame = document.getElementById('photo-modal-frame');
const photoModalPreview = document.getElementById('photo-modal-preview');
const photoModalImage = document.getElementById('photo-modal-image');
const photoModalLoader = document.getElementById('photo-modal-loader');
const photoModalClose = document.getElementById('photo-modal-close');
const photoModalPrev = document.getElementById('photo-modal-prev');
const photoModalNext = document.getElementById('photo-modal-next');
const photoModalZoom = document.getElementById('photo-modal-zoom');
const photoModalZoomOut = document.getElementById('photo-modal-zoom-out');
const photoModalZoomReset = document.getElementById('photo-modal-zoom-reset');
const photoItems = document.querySelectorAll('.photo-item');
const ZOOM_LEVELS = [1, 2, 3];
const PAN_THRESHOLD = 6;
let currentPhotoIndex = 0;
let photoLoadId = 0;
let zoomLevel = 0;
let panX = 0;
let panY = 0;
let pointerState = null;

// Collect all photos from all collections into a flat array
const allPhotos = Array.from(photoItems);

document.querySelectorAll('.photo-collection').forEach((section) => {
    const count = section.querySelectorAll('.photo-item').length;
    const title = section.querySelector('.collection-title');
    if (!title || count === 0) return;

    const meta = document.createElement('span');
    meta.className = 'collection-count';
    meta.textContent = String(count).padStart(2, '0');
    title.appendChild(meta);
});

// Open modal when clicking on a photo
photoItems.forEach((item, index) => {
    item.addEventListener('click', () => {
        currentPhotoIndex = index;
        openModal();
    });
});

function sameUrl(left, right) {
    if (!left || !right) return false;
    return new URL(left, document.baseURI).href === new URL(right, document.baseURI).href;
}

function setModalLoading(isLoading) {
    photoModal.classList.toggle('is-loading', isLoading);
    photoModal.setAttribute('aria-busy', isLoading ? 'true' : 'false');
    if (photoModalLoader) {
        photoModalLoader.setAttribute('aria-hidden', isLoading ? 'false' : 'true');
    }
}

function showPhotoAt(index) {
    const item = allPhotos[index];
    if (!item) return;

    const source = item.querySelector('.photo-image');
    const thumb = source.currentSrc || source.src;
    const full = source.dataset.full || thumb;
    const requestId = ++photoLoadId;
    const thumbReady = source.complete && source.naturalWidth > 0;
    const alreadyFull =
        sameUrl(photoModalImage.getAttribute('src'), full) &&
        photoModalImage.complete &&
        photoModalImage.naturalWidth > 0;

    photoModalPreview.alt = source.alt;
    photoModalImage.alt = source.alt;
    photoModal.classList.toggle('is-full-ready', alreadyFull);
    photoModal.classList.toggle('is-waiting', !thumbReady && !alreadyFull);

    if (!thumbReady && !alreadyFull) {
        const onThumb = () => {
            photoModalPreview.removeEventListener('load', onThumb);
            photoModalPreview.removeEventListener('error', onThumb);
            if (requestId !== photoLoadId) return;
            photoModal.classList.remove('is-waiting');
        };
        photoModalPreview.addEventListener('load', onThumb);
        photoModalPreview.addEventListener('error', onThumb);
    }

    if (!sameUrl(photoModalPreview.getAttribute('src'), thumb)) {
        photoModalPreview.src = thumb;
    }

    if (alreadyFull) {
        setModalLoading(false);
        return;
    }

    photoModalImage.removeAttribute('src');

    if (full === thumb) {
        photoModal.classList.remove('is-waiting');
        setModalLoading(false);
        return;
    }

    setModalLoading(true);

    const reveal = () => {
        if (requestId !== photoLoadId) return;
        photoModalImage.src = full;

        const finish = () => {
            if (requestId !== photoLoadId) return;
            photoModal.classList.add('is-full-ready');
            photoModal.classList.remove('is-waiting');
            setModalLoading(false);
        };

        if (typeof photoModalImage.decode === 'function') {
            photoModalImage.decode().then(finish).catch(finish);
            return;
        }

        finish();
    };

    const preloader = new Image();
    preloader.onload = () => {
        if (requestId !== photoLoadId) return;
        if (typeof preloader.decode === 'function') {
            preloader.decode().then(reveal).catch(reveal);
            return;
        }
        reveal();
    };
    preloader.onerror = () => {
        if (requestId !== photoLoadId) return;
        photoModal.classList.remove('is-waiting');
        setModalLoading(false);
    };
    preloader.src = full;
}

function applyZoom() {
    const scale = ZOOM_LEVELS[zoomLevel];
    if (zoomLevel === 0) {
        panX = 0;
        panY = 0;
    }

    photoModalFrame.style.transform = `translate(${panX}px, ${panY}px) scale(${scale})`;
    photoModal.classList.toggle('is-zoomed', zoomLevel > 0);
    photoModal.classList.toggle('is-zoomed-max', zoomLevel === ZOOM_LEVELS.length - 1);
    if (photoModalZoom) {
        photoModalZoom.hidden = zoomLevel === 0;
    }
}

function resetZoom() {
    zoomLevel = 0;
    panX = 0;
    panY = 0;
    pointerState = null;
    photoModal.classList.remove('is-panning');
    applyZoom();
}

function zoomTo(nextLevel, clientX, clientY) {
    const next = ZOOM_LEVELS[nextLevel];
    if (next === undefined || nextLevel === zoomLevel) return;

    const currentScale = ZOOM_LEVELS[zoomLevel];
    if (clientX != null && clientY != null) {
        const rect = photoModal.getBoundingClientRect();
        const originX = rect.left + rect.width / 2;
        const originY = rect.top + rect.height / 2;
        const localX = (clientX - originX - panX) / currentScale;
        const localY = (clientY - originY - panY) / currentScale;
        panX = clientX - originX - localX * next;
        panY = clientY - originY - localY * next;
    } else {
        const ratio = next / currentScale;
        panX *= ratio;
        panY *= ratio;
    }

    zoomLevel = nextLevel;
    applyZoom();
}

function openModal() {
    resetZoom();
    showPhotoAt(currentPhotoIndex);
    photoModal.classList.add('active');
    document.body.style.overflow = 'hidden';
}

function closeModal() {
    photoLoadId += 1;
    setModalLoading(false);
    resetZoom();
    photoModal.classList.remove('active');
    document.body.style.overflow = '';
}

// Close modal on close button click
if (photoModalClose) {
    photoModalClose.addEventListener('click', closeModal);
}

// Close modal on background click
photoModal.addEventListener('click', (e) => {
    if (e.target === photoModal) {
        closeModal();
    }
});

// Close modal on Escape key
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && photoModal.classList.contains('active')) {
        closeModal();
    }
});

// Navigate to previous photo
if (photoModalPrev) {
    photoModalPrev.addEventListener('click', (e) => {
        e.stopPropagation();
        currentPhotoIndex = (currentPhotoIndex - 1 + allPhotos.length) % allPhotos.length;
        openModal();
    });
}

// Navigate to next photo
if (photoModalNext) {
    photoModalNext.addEventListener('click', (e) => {
        e.stopPropagation();
        currentPhotoIndex = (currentPhotoIndex + 1) % allPhotos.length;
        openModal();
    });
}

if (photoModalZoomOut) {
    photoModalZoomOut.addEventListener('click', (e) => {
        e.stopPropagation();
        zoomTo(Math.max(0, zoomLevel - 1));
    });
}

if (photoModalZoomReset) {
    photoModalZoomReset.addEventListener('click', (e) => {
        e.stopPropagation();
        resetZoom();
    });
}

photoModalFrame.addEventListener('dragstart', (e) => {
    e.preventDefault();
});

photoModalFrame.addEventListener('pointerdown', (e) => {
    if (!photoModal.classList.contains('active') || e.button !== 0) return;
    pointerState = {
        id: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        panX,
        panY,
        moved: false,
    };
    photoModalFrame.setPointerCapture(e.pointerId);
});

photoModalFrame.addEventListener('pointermove', (e) => {
    if (!pointerState || e.pointerId !== pointerState.id) return;

    const dx = e.clientX - pointerState.x;
    const dy = e.clientY - pointerState.y;
    if (!pointerState.moved && Math.hypot(dx, dy) < PAN_THRESHOLD) return;
    if (zoomLevel === 0) {
        pointerState.moved = true;
        return;
    }

    pointerState.moved = true;
    photoModal.classList.add('is-panning');
    panX = pointerState.panX + dx;
    panY = pointerState.panY + dy;
    applyZoom();
});

function endPointer(e) {
    if (!pointerState || e.pointerId !== pointerState.id) return;

    const wasPan = pointerState.moved;
    const { x, y } = pointerState;
    pointerState = null;
    photoModal.classList.remove('is-panning');

    if (!wasPan && zoomLevel < ZOOM_LEVELS.length - 1) {
        zoomTo(zoomLevel + 1, e.clientX ?? x, e.clientY ?? y);
    }
}

photoModalFrame.addEventListener('pointerup', endPointer);
photoModalFrame.addEventListener('pointercancel', endPointer);

// Keyboard navigation (arrow keys)
document.addEventListener('keydown', (e) => {
    if (photoModal.classList.contains('active')) {
        if (e.key === 'ArrowLeft') {
            currentPhotoIndex = (currentPhotoIndex - 1 + allPhotos.length) % allPhotos.length;
            openModal();
        } else if (e.key === 'ArrowRight') {
            currentPhotoIndex = (currentPhotoIndex + 1) % allPhotos.length;
            openModal();
        }
    }
});

// Lazy loading for images
if ('IntersectionObserver' in window) {
    const imageObserver = new IntersectionObserver((entries, observer) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                const img = entry.target;
                if (img.dataset.src) {
                    img.src = img.dataset.src;
                    img.removeAttribute('data-src');
                }
                observer.unobserve(img);
            }
        });
    });

    document.querySelectorAll('.photo-image[data-src]').forEach(img => {
        imageObserver.observe(img);
    });
}
