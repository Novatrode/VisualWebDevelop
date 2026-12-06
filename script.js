// Nomor di data-profile-index dipake buat buka slide orang yang kartunya diklik.
document.querySelectorAll('.team-card[data-profile-index]').forEach((card) => {
	card.addEventListener('click', () => {
		const index = card.dataset.profileIndex;
		$('#profileCarousel').carousel(Number(index));
		document.querySelector('#about').scrollIntoView({ behavior: 'smooth' });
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
	const categoryLabel = options.category ? document.querySelector(options.category) : null;
	const audioControls = muteButton ? muteButton.closest('.coverflow-audio-control') : null;
	let activeIndex = 0;
	let isMuted = true;
	let isPlaying = true;
	let touchStartX = 0;
	let lastWheelNavigation = 0;

	const updateMuteButton = () => {
		if (!muteButton || !muteIcon) return;
		muteIcon.src = isMuted ? 'asset/icon/speaker-muted.png' : 'asset/icon/speaker-on.png';
		muteButton.setAttribute('aria-label', isMuted ? 'Unmute video' : 'Mute video');
		muteButton.setAttribute('aria-pressed', String(!isMuted));
	};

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

		if (categoryLabel) categoryLabel.textContent = cards[activeIndex].dataset.category;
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
	playIcon: '#coverflowPlayIcon'
});

// Setup kedua buat carousel YouTube; nggak perlu tombol mute/play lokal karena kontrolnya dari YouTube.
initializeCoverflow({
	container: '#otherProjectsCoverflow',
	previous: '#otherProjectsPrev',
	next: '#otherProjectsNext',
	category: '#otherProjectCategory'
});

// Nama folder bisa beda, jadi nama yang mau ditampilin disimpen di sini.
const igfarCreatorDisplayNames = {
	Ariq: 'Hafizh Ariqah',
	Chrisjohn: 'Chrisjhon Prabowo',
	Juno: 'THEODI JUNNO DENADI',
	Rafka: 'RAFKA KHAIRULL ANAM'
};

// Tiap grup nyimpen nama proyek, folder, orang, dan nama file gambarnya.
const igfarProjectGroups = [
	{
		type: 'AI Binatang',
		folder: 'AI Binatang',
		creators: [
			{ name: 'Ariq', folder: 'Ariq', files: ['1.jpg', '2.jpg', '3.jpg'] },
			{ name: 'Chrisjohn', folder: 'Chrishjon', files: ['1.JPG', '2.JPG', '3.JPG'] },
			{ name: 'Juno', folder: 'Juno', files: ['1.jpg', '2.jpg', '3.jpg'] },
			{ name: 'Rafka', folder: 'Rafka', files: ['1.png', '2.png', '3.jpeg'] }
		]
	},
	{
		type: 'Cover Novel',
		folder: 'Cover Novel',
		creators: [
			{ name: 'Ariq', folder: 'Ariq', files: ['1796178374189.jpg'] },
			{ name: 'Chrisjohn', folder: 'Chrishjon', files: ['IMG_6368.JPG'] },
			{ name: 'Juno', folder: 'Juno', files: ['1796542399291.jpg'] },
			{ name: 'Rafka', folder: 'Rafka', files: ['Cover.png'] }
		]
	},
	{
		type: 'Mobil',
		folder: 'Mobil',
		creators: [
			{ name: 'Ariq', folder: 'Ariq', files: ['1.jpg', '2.jpg', '3.jpg'] },
			{ name: 'Chrisjohn', folder: 'Chrisjohn', files: ['1.jpg', '2.jpg', '3.jpg'] },
			{ name: 'Juno', folder: 'Juno', files: ['1.jpg', '2.jpg', '3.jpg'] },
			{ name: 'Rafka', folder: 'Rafka', files: ['1.png', '2.png', '3.png'] }
		]
	},
	{
		type: 'Poster Iklan',
		folder: 'Poster iklan',
		creators: [
			{ name: 'Ariq', folder: 'Ariq', files: ['1.jpg', '2.jpg', '3.jpg'] },
			{ name: 'Chrisjohn', folder: 'Chrishjohn', files: ['1.JPG', '2.JPG', '3.JPG'] },
			{ name: 'Juno', folder: 'Juno', files: ['1.jpg', '2.jpg', '3.jpg'] },
			{ name: 'Rafka', folder: 'Rafka', files: ['1.png', '2.png', 'Gemini_Generated_Image.jpeg'] }
		]
	}
];

// Daftar bertingkat tadi diratain jadi satu list biar gampang dibuat kartu galeri.
const igfarItems = [];
igfarProjectGroups.forEach((group) => {
	group.creators.forEach((creator) => {
		creator.files.forEach((file) => {
			igfarItems.push({
				project: group.type,
				creator: creator.name,
				file,
				src: `asset/Tugas Pa Igfar/${group.folder}/${creator.folder}/${file}`
			});
		});
	});
});

const igfarGallery = document.querySelector('#igfarGallery');

if (igfarGallery) {
	// Elemen-elemen ini dipake buat baca pilihan filter dan nunjukin jumlah hasil.
	const projectFilter = document.querySelector('#igfarProjectFilter');
	const creatorFilter = document.querySelector('#igfarCreatorFilter');
	const resetFilters = document.querySelector('#igfarReset');
	const resultCount = document.querySelector('#igfarResultCount');
	const emptyState = document.querySelector('#igfarEmptyState');

	// Bikin elemen HTML buat satu gambar, nama proyek, dan nama pembuat.
	const createIgfarCard = (item) => {
		const card = document.createElement('article');
		card.className = 'igfar-card';
		card.dataset.project = item.project;
		card.dataset.creator = item.creator;

		const image = document.createElement('img');
		image.src = encodeURI(item.src);
		image.alt = `${item.project} artwork by ${igfarCreatorDisplayNames[item.creator]}`;
		image.loading = 'lazy';

		const metadata = document.createElement('div');
		metadata.className = 'igfar-card-metadata';

		const projectTag = document.createElement('span');
		projectTag.className = 'igfar-project-tag';
		projectTag.dataset.project = item.project;
		projectTag.textContent = item.project;

		const creatorName = document.createElement('p');
		creatorName.className = 'igfar-creator-name';
		creatorName.textContent = igfarCreatorDisplayNames[item.creator];

		metadata.append(projectTag, creatorName);
		card.append(image, metadata);
		return card;
	};

	igfarItems.forEach((item) => igfarGallery.append(createIgfarCard(item)));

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
