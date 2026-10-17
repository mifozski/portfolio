// Photo modal functionality
const photoModal = document.getElementById('photo-modal');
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
    const src = source.currentSrc || source.src;
    const requestId = ++photoLoadId;

    photoModalImage.alt = source.alt;

    const finish = () => {
        if (requestId !== photoLoadId) return;
        setModalLoading(false);
    };

    if (photoModalImage.src !== src) {
        photoModalImage.src = src;
    }

    if (photoModalImage.complete && photoModalImage.naturalWidth > 0) {
        finish();
        return;
    }

    setModalLoading(true);

    const onDone = () => {
        photoModalImage.removeEventListener('load', onDone);
        photoModalImage.removeEventListener('error', onDone);
        if (requestId !== photoLoadId) return;

        if (typeof photoModalImage.decode === 'function') {
            photoModalImage.decode().then(finish).catch(finish);
            return;
        }

        finish();
    };

    photoModalImage.addEventListener('load', onDone);
    photoModalImage.addEventListener('error', onDone);
}

function applyZoom() {
    const scale = ZOOM_LEVELS[zoomLevel];
    if (zoomLevel === 0) {
        panX = 0;
        panY = 0;
    }

    photoModalImage.style.transform = `translate(${panX}px, ${panY}px) scale(${scale})`;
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

photoModalImage.addEventListener('dragstart', (e) => {
    e.preventDefault();
});

photoModalImage.addEventListener('pointerdown', (e) => {
    if (!photoModal.classList.contains('active') || e.button !== 0) return;
    pointerState = {
        id: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        panX,
        panY,
        moved: false,
    };
    photoModalImage.setPointerCapture(e.pointerId);
});

photoModalImage.addEventListener('pointermove', (e) => {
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

photoModalImage.addEventListener('pointerup', endPointer);
photoModalImage.addEventListener('pointercancel', endPointer);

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
