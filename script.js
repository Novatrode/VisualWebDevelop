// Nomor di data-profile-index dipake buat buka slide orang yang kartunya diklik.
document.querySelectorAll('.team-card[data-profile-index]').forEach((card) => {
	card.addEventListener('click', () => {
		const index = card.dataset.profileIndex;
		$('#profileCarousel').carousel(Number(index));
		const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
		document.querySelector('#about').scrollIntoView({ behavior });
	});
});

// Fungsi ini nyiapin tombol, swipe, dan posisi kartu; dipake ulang buat dua carousel.
const initializeCoverflow = (options) => {
	const coverflow = document.querySelector(options.container);
	if (!coverflow) return;

	const cards = Array.from(coverflow.querySelectorAll('.coverflow-card'));
	const prevButton = document.querySelector(options.previous);
	const nextButton = document.querySelector(options.next);
	const muteButton = options.mute ? document.querySelector(options.mute) : null;
	const muteIcon = options.muteIcon ? document.querySelector(options.muteIcon) : null;
	const playButton = options.play ? document.querySelector(options.play) : null;
	const playIcon = options.playIcon ? document.querySelector(options.playIcon) : null;
	const timeline = options.timeline ? document.querySelector(options.timeline) : null;
	const description = options.description ? document.querySelector(options.description) : null;
	const timelineImage = timeline ? timeline.querySelector('img') : null;
	const timelineLabel = timeline ? timeline.querySelector('figcaption') : null;
	const audioControls = muteButton ? muteButton.closest('.coverflow-audio-control') : null;
	let activeIndex = 0;
	let isMuted = true;
	let isPlaying = true;
	let touchStartX = 0;
	let lastWheelNavigation = 0;

	// Biar ikon mute sama status suaranya cocok sama video.
	const updateMuteButton = () => {
		if (!muteButton || !muteIcon) return;
		muteIcon.src = isMuted ? 'asset/icon/speaker-muted.png' : 'asset/icon/speaker-on.png';
		muteButton.setAttribute('aria-label', isMuted ? 'Unmute video' : 'Mute video');
		muteButton.setAttribute('aria-pressed', String(!isMuted));
	};

	// Biar ikon play sama status videonya selalu cocok.
	const updatePlayButton = () => {
		if (!playButton || !playIcon) return;
		playIcon.src = isPlaying ? 'asset/icon/pause.png' : 'asset/icon/play.png';
		playButton.setAttribute('aria-label', isPlaying ? 'Pause video' : 'Play video');
		playButton.setAttribute('aria-pressed', String(isPlaying));
	};

	const getRelativePosition = (index) => {
		let position = index - activeIndex;
		if (position > cards.length / 2) position -= cards.length;
		if (position < -cards.length / 2) position += cards.length;
		return position;
	};

	const stopYouTubePlayer = (card) => {
		const iframe = card.querySelector('iframe');
		if (iframe) iframe.remove();
		const posterButton = card.querySelector('.coverflow-poster-button');
		if (posterButton) posterButton.hidden = false;
	};

	// Biar hemat, iframe YouTube baru dibuat pas kartu itu jadi slide aktif.
	const startYouTubePlayer = (card) => {
		const media = card.querySelector('.coverflow-media');
		if (media.querySelector('iframe')) return;

		const posterButton = media.querySelector('.coverflow-poster-button');
		if (posterButton) posterButton.hidden = true;

		const iframe = document.createElement('iframe');
		iframe.src = `https://www.youtube-nocookie.com/embed/${card.dataset.youtubeId}?autoplay=1&mute=1&controls=1&playsinline=1&rel=0`;
		iframe.title = `${card.querySelector('h2').textContent} video on YouTube`;
		iframe.allow = 'autoplay; encrypted-media; picture-in-picture';
		iframe.allowFullscreen = true;
		iframe.loading = 'lazy';
		media.append(iframe);
	};

	// Nomornya nentuin kartu tengah, kartu samping, video yang jalan, dan labelnya.
	const updateCoverflow = (index) => {
		activeIndex = (index + cards.length) % cards.length;
		const activeCard = cards[activeIndex];
		if (description) description.textContent = activeCard.dataset.description || '';
		if (timelineImage && timelineLabel && activeCard.dataset.timeline) {
			const creator = activeCard.querySelector('h2').textContent.trim();
			timelineImage.src = activeCard.dataset.timeline;
			timelineImage.alt = `Timeline color grading ${creator}`;
			timelineLabel.textContent = `Timeline ${creator}`;
		}
		let activeVideo;
		let activeYouTubePlayer = false;

		cards.forEach((card, cardIndex) => {
			const position = getRelativePosition(cardIndex);
			card.classList.remove('is-active', 'is-prev', 'is-next', 'is-far-prev', 'is-far-next', 'is-near');
			card.setAttribute('aria-current', 'false');

			const video = card.querySelector('video');
			if (video) {
				video.pause();
				video.muted = isMuted;
			}

			if (position === 0) {
				card.classList.add('is-active', 'is-near');
				card.setAttribute('aria-current', 'true');
				if (card.dataset.youtubeId) {
					activeYouTubePlayer = true;
					startYouTubePlayer(card);
				} else {
					activeVideo = video;
				}
			} else if (position === -1) {
				card.classList.add('is-prev', 'is-near');
			} else if (position === 1) {
				card.classList.add('is-next', 'is-near');
			} else if (position < 0) {
				card.classList.add('is-far-prev');
			} else {
				card.classList.add('is-far-next');
			}

			if (card.dataset.youtubeId && position !== 0) stopYouTubePlayer(card);
		});

		if (audioControls) audioControls.style.display = activeYouTubePlayer ? 'none' : '';
		isPlaying = true;
		updatePlayButton();
		if (activeVideo) {
			activeVideo.play().catch(() => {
				if (activeVideo !== cards[activeIndex].querySelector('video')) return;
				isPlaying = false;
				updatePlayButton();
			});
		}
	};

	// Klik kartu, panah, atau scroll buat pindah slide.
	cards.forEach((card, index) => {
		card.addEventListener('click', () => updateCoverflow(index));
	});

	prevButton.addEventListener('click', () => updateCoverflow(activeIndex - 1));
	nextButton.addEventListener('click', () => updateCoverflow(activeIndex + 1));

	coverflow.addEventListener('wheel', (event) => {
		const delta = Math.abs(event.deltaY) >= Math.abs(event.deltaX) ? event.deltaY : event.deltaX;
		if (Math.abs(delta) < 20) return;
		event.preventDefault();
		if (Date.now() - lastWheelNavigation < 450) return;
		lastWheelNavigation = Date.now();
		updateCoverflow(activeIndex + (delta > 0 ? 1 : -1));
	}, { passive: false });

	// Tombol ini cuma buat video biasa, bukan player YouTube.
	if (muteButton) {
		muteButton.addEventListener('click', () => {
			const activeVideo = cards[activeIndex].querySelector('video');
			if (!activeVideo) return;
			isMuted = !isMuted;
			activeVideo.muted = isMuted;
			updateMuteButton();
		});
	}

	if (playButton) {
		playButton.addEventListener('click', () => {
			const video = cards[activeIndex].querySelector('video');
			if (!video) return;
			if (video.paused) {
				isPlaying = true;
				updatePlayButton();
				video.play().catch(() => {
					if (video !== cards[activeIndex].querySelector('video')) return;
					isPlaying = false;
					updatePlayButton();
				});
			} else {
				video.pause();
				isPlaying = false;
				updatePlayButton();
			}
		});
	}

	// Geser layar ke samping buat ganti slide.
	coverflow.addEventListener('touchstart', (event) => {
		touchStartX = event.changedTouches[0].clientX;
	}, { passive: true });

	coverflow.addEventListener('touchend', (event) => {
		const distance = event.changedTouches[0].clientX - touchStartX;
		if (Math.abs(distance) < 45) return;
		updateCoverflow(activeIndex + (distance < 0 ? 1 : -1));
	}, { passive: true });

	updateMuteButton();
	updateCoverflow(0);
};

// Di sini kita kasih tahu fungsi tadi tombol dan video mana yang dipake carousel color grading.
initializeCoverflow({
	container: '#colorGradingCoverflow',
	previous: '#coverflowPrev',
	next: '#coverflowNext',
	mute: '#coverflowMute',
	muteIcon: '#coverflowMuteIcon',
	play: '#coverflowPlay',
	playIcon: '#coverflowPlayIcon',
	timeline: '#colorGradingTimeline'
});

// Setup kedua buat carousel YouTube; nggak perlu tombol mute/play lokal karena kontrolnya dari YouTube.
initializeCoverflow({
	container: '#otherProjectsCoverflow',
	previous: '#otherProjectsPrev',
	next: '#otherProjectsNext',
	description: '#otherProjectsDescription'
});

// Bagian ini ngatur galeri, popup, sama filter proyek.
const igfarGallery = document.querySelector('#igfarGallery');

if (igfarGallery) {
	// Elemen-elemen ini dipake buat baca pilihan filter dan nunjukin jumlah hasil.
	const projectFilter = document.querySelector('#igfarProjectFilter');
	const creatorFilter = document.querySelector('#igfarCreatorFilter');
	const resetFilters = document.querySelector('#igfarReset');
	const resultCount = document.querySelector('#igfarResultCount');
	const emptyState = document.querySelector('#igfarEmptyState');
	const lightbox = document.querySelector('#igfarLightbox');
	const lightboxImage = document.querySelector('#igfarLightboxImage');
	const lightboxProject = document.querySelector('#igfarLightboxProject');
	const lightboxTitle = document.querySelector('#igfarLightboxTitle');
	const lightboxCreator = document.querySelector('#igfarLightboxCreator');
	const lightboxDescription = document.querySelector('#igfarLightboxDescription');
	const lightboxClose = document.querySelector('#igfarLightboxClose');
	const igfarCards = Array.from(igfarGallery.querySelectorAll('.igfar-card'));
	let lightboxOpener = null;

	// Biar kartu galeri bisa dipilih pakai keyboard dan buka popup.
	igfarCards.forEach((card) => {
		const title = card.querySelector('.igfar-card-title').textContent.trim();
		const creator = card.querySelector('.igfar-creator-name').textContent.trim();
		card.tabIndex = 0;
		card.setAttribute('role', 'button');
		card.setAttribute('aria-haspopup', 'dialog');
		card.setAttribute('aria-controls', lightbox.id);
		card.setAttribute('aria-label', `View ${title} by ${creator}`);
	});

	// Masukin foto sama info kartu yang dipilih ke popup.
	const updateLightbox = () => {
		const card = lightboxOpener;
		const image = card.querySelector('img');
		lightboxImage.src = image.currentSrc || image.src;
		lightboxImage.alt = image.alt;
		lightboxProject.textContent = card.dataset.project;
		lightboxProject.dataset.project = card.dataset.project;
		lightboxTitle.textContent = card.querySelector('.igfar-card-title').textContent;
		lightboxCreator.textContent = card.querySelector('.igfar-creator-name').textContent;
		lightboxDescription.textContent = card.querySelector('.igfar-card-description').textContent;
	};

	// Buka popup yang isinya detail kartu pilihan.
	const openLightbox = (card) => {
		lightboxOpener = card;
		updateLightbox();
		lightbox.showModal();
	};

	igfarGallery.addEventListener('click', (event) => {
		const card = event.target instanceof Element ? event.target.closest('.igfar-card') : null;
		if (card && !card.hidden) openLightbox(card);
	});

	igfarGallery.addEventListener('keydown', (event) => {
		const card = event.target instanceof Element ? event.target.closest('.igfar-card') : null;
		if (!card || card.hidden || !['Enter', ' '].includes(event.key)) return;
		event.preventDefault();
		openLightbox(card);
	});

	// Tutup popup lewat tombol, klik area luar, atau tombol Escape.
	lightboxClose.addEventListener('click', () => lightbox.close());
	lightbox.addEventListener('click', (event) => {
		if (event.target === lightbox) lightbox.close();
	});
	lightbox.addEventListener('close', () => {
		lightboxImage.removeAttribute('src');
		lightboxOpener?.focus();
		lightboxOpener = null;
	});
	lightbox.addEventListener('keydown', (event) => {
		if (event.key === 'Escape') {
			event.preventDefault();
			lightbox.close();
		}
	});

	// Cek proyek dan pembuatnya; kartu yang nggak cocok dikasih hidden.
	const applyIgfarFilters = () => {
		let visibleCount = 0;
		igfarGallery.querySelectorAll('.igfar-card').forEach((card) => {
			const matchesProject = projectFilter.value === 'all' || card.dataset.project === projectFilter.value;
			const matchesCreator = creatorFilter.value === 'all' || card.dataset.creator === creatorFilter.value;
			card.hidden = !(matchesProject && matchesCreator);
			if (!card.hidden) visibleCount += 1;
		});

		resultCount.textContent = `${visibleCount} ${visibleCount === 1 ? 'project' : 'projects'}`;
		emptyState.hidden = visibleCount > 0;
	};

	projectFilter.addEventListener('change', applyIgfarFilters);
	creatorFilter.addEventListener('change', applyIgfarFilters);
	resetFilters.addEventListener('click', () => {
		projectFilter.value = 'all';
		creatorFilter.value = 'all';
		applyIgfarFilters();
	});

	applyIgfarFilters();
}

// Bagian halaman muncul pas masuk layar, terus ngilang pas keluar.
const revealTargets = document.querySelectorAll('main > section, .site-footer');

if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
	const revealObserver = new IntersectionObserver((entries) => {
		entries.forEach((entry) => {
			entry.target.classList.toggle('is-visible', entry.isIntersecting);
		});
	}, { threshold: 0.12 });

	revealTargets.forEach((target) => {
		target.classList.add('page-reveal');
		revealObserver.observe(target);
	});
}
