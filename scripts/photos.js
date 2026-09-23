// Photo modal functionality
const photoModal = document.getElementById('photo-modal');
const photoModalImage = document.getElementById('photo-modal-image');
const photoModalLoader = document.getElementById('photo-modal-loader');
const photoModalClose = document.getElementById('photo-modal-close');
const photoModalPrev = document.getElementById('photo-modal-prev');
const photoModalNext = document.getElementById('photo-modal-next');
const photoItems = document.querySelectorAll('.photo-item');
let currentPhotoIndex = 0;
let photoLoadId = 0;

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

function openModal() {
    showPhotoAt(currentPhotoIndex);
    photoModal.classList.add('active');
    document.body.style.overflow = 'hidden';
}

function closeModal() {
    photoLoadId += 1;
    setModalLoading(false);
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
