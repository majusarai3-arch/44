document.addEventListener('DOMContentLoaded', function () {
    const OGADS_LINK = 'https://appverification.net/cl/i/8dpew6';
    const HOME_TITLE = 'AllYouNeed Free — Everything You Need. Absolutely Free.';

    let contentData = {};

    // Asynchronously fetch and parse content data from data.json
    async function fetchContentData() {
        const loadingElement = document.getElementById('loading');
        if (loadingElement) {
            loadingElement.classList.remove('hidden');
        }

        try {
            const response = await fetch('data.json');
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            contentData = await response.json();
            
            if (loadingElement) {
                loadingElement.classList.add('hidden');
            }
            handleUrlHash();
        } catch (error) {
            console.error('Error fetching content data:', error);
            const mainContent = document.getElementById('content-display-wrapper');
            if (mainContent) {
                mainContent.innerHTML = `
                    <div class="text-center text-red-600 dark:text-red-400 p-8 rounded-xl bg-gray-50 dark:bg-gray-700">
                        ⚠️ Sorry, we couldn’t load the content. Please check your internet connection and try refreshing the page.
                    </div>
                `;
            }
        }
    }

    // IntersectionObserver for lazy loading images
    const imageObserver = new IntersectionObserver((entries, observer) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                const img = entry.target;
                img.src = img.dataset.src;
                img.onload = () => {
                    img.classList.remove('lazy-image');
                };
                observer.unobserve(img);
            }
        });
    }, {
        rootMargin: '100px 0px',
        threshold: 0.1
    });

    function createItemCard(item, tab, subtab) {
        const subtabUrl = subtab ? `&subtab=${subtab}` : '';
        const titleEncoded = encodeURIComponent(item.title.replace(/\s+/g, '-'));
        const imageUrl = item.imageUrl || 'https://placehold.co/600x400/5e548e/ffffff?font=inter&text=Placeholder';
        const isPlaceholder = !item.imageUrl;

        return `
            <a href="#page=details&tab=${tab}&id=${titleEncoded}${subtabUrl}" class="item-card bg-gray-50 dark:bg-gray-700 rounded-xl shadow-md overflow-hidden hover:shadow-lg transition-all duration-300 transform hover:-translate-y-1 block">
                <img data-src="${imageUrl}" alt="${item.title}" class="content-item-image lazy-image">
                <div class="p-6">
                    <h3 class="text-xl font-bold mb-2 text-gray-800 dark:text-white">${item.title}</h3>
                    <p class="text-sm text-gray-600 dark:text-gray-400">${item.description}</p>
                </div>
            </a>
        `;
    }

    function renderContent(tab, subtab = null) {
        const container = subtab ? document.getElementById(`${tab}-${subtab}-content`) : document.getElementById(tab);
        if (!container) return;
        
        document.querySelectorAll('.tab-content').forEach(el => el.classList.add('hidden'));

        const parentTab = document.getElementById(tab);
        if (parentTab) {
            parentTab.classList.remove('hidden');
        }
        if (subtab) {
            document.querySelectorAll('.subtab-content').forEach(el => el.classList.add('hidden'));
            const subtabContainer = document.getElementById(`${tab}-${subtab}-content`);
            if (subtabContainer) {
                subtabContainer.classList.remove('hidden');
            }
        }
        container.innerHTML = '';
        
        const items = subtab ? contentData.contentData[tab][subtab] : contentData.contentData[tab];
        if (Array.isArray(items)) {
            items.forEach(item => {
                container.innerHTML += createItemCard(item, tab, subtab);
            });
        } else if (tab === 'home') {
            const allItems = [].concat(...Object.values(contentData.contentData).flatMap(category => {
                if (Array.isArray(category)) return category;
                return (category && Object.values(category).flat()) || [];
            }));
            allItems.forEach(item => {
                const itemTab = Object.keys(contentData.contentData).find(key => {
                    const subcategories = contentData.contentData[key];
                    if (Array.isArray(subcategories)) {
                        return subcategories.some(i => i.title === item.title);
                    }
                    return subcategories && Object.values(subcategories).flat().some(i => i.title === item.title);
                });
                let itemSubtab = null;
                if (itemTab && !Array.isArray(contentData.contentData[itemTab])) {
                    itemSubtab = Object.keys(contentData.contentData[itemTab]).find(key => contentData.contentData[itemTab][key].some(i => i.title === item.title));
                }
                container.innerHTML += createItemCard(item, itemTab, itemSubtab);
            });
        }
        
        document.querySelectorAll('.lazy-image').forEach(img => imageObserver.observe(img));

        document.querySelectorAll(`.subtab-button[data-tab-id="${tab}"]`).forEach(btn => {
            btn.classList.remove('subtab-active');
            btn.classList.add('text-gray-500', 'border-transparent');
        });
        if (subtab) {
            const activeSubtabBtn = document.querySelector(`.subtab-button[data-tab-id="${tab}"][data-subtab="${subtab}"]`);
            if (activeSubtabBtn) {
                activeSubtabBtn.classList.add('subtab-active');
            }
        }
    }

    function showDetailsPage(item, tab, subtab) {
        document.getElementById('main-content').classList.add('hidden');
        document.getElementById('details-page').classList.remove('hidden');
        const detailsContainer = document.getElementById('item-details');
        const youtubeHtml = item.youtubeVideoId ? `
            <div class="aspect-video w-full max-w-2xl mx-auto rounded-lg overflow-hidden shadow-lg mt-6">
                <iframe class="w-full h-full" src="https://www.youtube.com/embed/${item.youtubeVideoId}?rel=0" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>
            </div>
        ` : '';
        const galleryHtml = item.galleryImages && item.galleryImages.length > 0 ? `
            <div class="mt-6">
                <h4 class="text-xl font-bold mb-4 text-gray-800 dark:text-white">Gallery</h4>
                <img id="main-gallery-image" data-src="${item.galleryImages[0]}" alt="${item.title} gallery" class="gallery-image lazy-image mb-4">
                <div class="flex space-x-2 overflow-x-auto">
                    ${item.galleryImages.map((img, index) => `
                        <img data-src="${img}" alt="Thumbnail ${index + 1}" class="gallery-thumbnail lazy-image ${index === 0 ? 'active' : ''}" data-index="${index}">
                    `).join('')}
                </div>
            </div>
        ` : '';
        const requirementsHtml = item.systemRequirements ? `
            <div class="mt-6">
                <h4 class="text-xl font-bold mb-4 text-gray-800 dark:text-white">System Requirements</h4>
                <ul class="list-disc list-inside space-y-2 text-gray-600 dark:text-gray-400">
                    ${Object.keys(item.systemRequirements).map(key => `<li>${key.toUpperCase()}: ${item.systemRequirements[key]}</li>`).join('')}
                </ul>
            </div>
        ` : '';
        const fullDescriptionHtml = item.fullDescription ? `
            <div class="mt-8 text-gray-700 dark:text-gray-300">
                <h3 class="text-2xl font-bold mb-4 text-gray-800 dark:text-white">Full Description</h3>
                <p>${item.fullDescription}</p>
            </div>
        ` : '';
        const titleEncoded = encodeURIComponent(item.title.replace(/\s+/g, '-'));
        const subtabUrl = subtab ? `&subtab=${subtab}` : '';
        const lockerUrl = `#page=locker&tab=${tab}&id=${titleEncoded}${subtabUrl}`;
        detailsContainer.innerHTML = `
            <div class="text-center md:text-left">
                <img data-src="${item.imageUrl}" alt="${item.title}" class="w-32 h-32 mx-auto md:mx-0 rounded-full shadow-lg mb-4 lazy-image">
                <h1 class="text-4xl font-extrabold mb-2 text-gray-800 dark:text-white">${item.title}</h1>
                <p class="text-lg text-gray-600 dark:text-gray-400 mb-4">${item.description}</p>
            </div>
            ${fullDescriptionHtml}
            ${youtubeHtml}
            ${galleryHtml}
            ${requirementsHtml}
            <div class="mt-8 text-center">
                <a href="${lockerUrl}" class="download-button bg-blue-500 text-white font-bold py-3 px-8 rounded-full text-lg hover:bg-blue-600 transition-transform transform hover:scale-105 duration-300">
                    Download Now
                </a>
            </div>
        `;
        document.querySelectorAll('.lazy-image').forEach(img => imageObserver.observe(img));
        if (item.galleryImages && item.galleryImages.length > 0) {
            const thumbnails = document.querySelectorAll('.gallery-thumbnail');
            const mainImage = document.getElementById('main-gallery-image');
            thumbnails.forEach(thumb => {
                thumb.addEventListener('click', () => {
                    thumbnails.forEach(t => t.classList.remove('active'));
                    thumb.classList.add('active');
                    mainImage.src = thumb.dataset.src;
                });
            });
        }
    }

    function showLockerPage(downloadUrl, itemTitle) {
        document.getElementById('main-content').classList.add('hidden');
        document.getElementById('details-page').classList.add('hidden');
        document.getElementById('locker-page').classList.remove('hidden');
        const cpaOfferLink = document.getElementById('cpa-offer-link');
        const downloadRedirectButton = document.getElementById('download-redirect-button');
        const verificationText = document.getElementById('verification-text');
        const returnText = document.getElementById('return-text');
        const lockerTitle = document.getElementById('locker-item-title');
        lockerTitle.textContent = itemTitle;
        cpaOfferLink.href = OGADS_LINK;
        cpaOfferLink.classList.remove('hidden');
        downloadRedirectButton.classList.add('hidden');
        verificationText.classList.remove('hidden');
        returnText.classList.remove('hidden');
        verificationText.classList.remove('verify-dots');
        verificationText.textContent = 'The offer link will open in a new tab.';
        cpaOfferLink.onclick = (event) => {
            event.preventDefault();
            cpaOfferLink.classList.add('hidden');
            returnText.classList.add('hidden');
            verificationText.classList.remove('hidden');
            verificationText.textContent = 'We are verifying your offer now...';
            verificationText.classList.add('verify-dots');
            window.open(cpaOfferLink.href, '_blank');
            setTimeout(() => {
                verificationText.classList.remove('verify-dots');
                verificationText.classList.add('hidden');
                downloadRedirectButton.textContent = "I've Completed the Offer, Take Me to My Download";
                downloadRedirectButton.classList.remove('hidden');
                downloadRedirectButton.onclick = () => {
                    window.location.href = downloadUrl;
                };
            }, 60000);
        };
    }

    function handleUrlHash() {
        const hash = window.location.hash.substring(1);
        const params = new URLSearchParams(hash);
        const page = params.get('page');
        const tab = params.get('tab') || 'home';
        const subtab = params.get('subtab');
        const id = params.get('id');

        document.getElementById('main-content').classList.add('hidden');
        document.getElementById('details-page').classList.add('hidden');
        document.getElementById('locker-page').classList.add('hidden');

        document.querySelectorAll('.tab-button').forEach(btn => {
            btn.classList.remove('tab-active');
            btn.classList.remove('text-gray-200');
            btn.classList.add('text-gray-200', 'hover:text-white');
        });

        document.querySelectorAll('.subtab-button').forEach(btn => {
            btn.classList.remove('subtab-active');
            btn.classList.add('text-gray-500', 'border-transparent');
        });

        if (page === 'details' && tab && id) {
            let item = findItemById(id, tab, subtab);
            if (item) {
                showDetailsPage(item, tab, subtab);
                document.getElementById('details-page').classList.remove('hidden');
                document.title = item.title + ' - AllYouNeed Free';
            } else {
                window.location.hash = `page=tab&tab=home`;
            }
        } else if (page === 'locker' && tab && id) {
            let item = findItemById(id, tab, subtab);
            if (item) {
                showLockerPage(item.downloadUrl, item.title);
            } else {
                window.location.hash = `page=tab&tab=home`;
            }
        } else {
            document.getElementById('main-content').classList.remove('hidden');
            
            document.querySelectorAll('.tab-content').forEach(el => el.classList.add('hidden'));
            const activeTabElement = document.getElementById(tab);
            if (activeTabElement) {
                activeTabElement.classList.remove('hidden');
            }
            
            const activeTabBtn = document.querySelector(`.tab-button[data-tab="${tab}"]`);
            if (activeTabBtn) {
                activeTabBtn.classList.add('tab-active');
                activeTabBtn.classList.remove('text-gray-200', 'hover:text-white');
            }
            if (['software', 'games', 'assets'].includes(tab)) {
                let activeSubtab = subtab;
                if (!activeSubtab || !contentData[tab][activeSubtab]) {
                    if (tab === 'software') activeSubtab = 'pc';
                    if (tab === 'games') activeSubtab = 'pc';
                    if (tab === 'assets') activeSubtab = 'programming';
                    window.location.hash = `page=tab&tab=${tab}&subtab=${activeSubtab}`;
                    return;
                }
                renderContent(tab, activeSubtab);
                const activeSubtabBtn = document.querySelector(`.subtab-button[data-tab-id="${tab}"][data-subtab="${activeSubtab}"]`);
                if (activeSubtabBtn) {
                    activeSubtabBtn.classList.add('subtab-active');
                }
            } else {
                renderContent(tab);
            }
            document.getElementById('main-title').textContent = HOME_TITLE;
            document.title = HOME_TITLE;
            const bgElement = document.getElementById('main-content-wrapper');
            const bgClasses = ['bg-courses', 'bg-software', 'bg-games', 'bg-assets', 'bg-ai', 'bg-books', 'bg-home'];
            bgClasses.forEach(c => bgElement.classList.remove(c));
            bgElement.classList.add(`bg-${tab}`);
        }
    }

    function findItemById(id, tab, subtab) {
        let item = null;
        if (subtab && contentData[tab] && contentData[tab][subtab]) {
            item = contentData[tab][subtab].find(i => encodeURIComponent(i.title.replace(/\s+/g, '-')) === id);
        } else if (contentData[tab] && Array.isArray(contentData[tab])) {
            item = contentData[tab].find(i => encodeURIComponent(i.title.replace(/\s+/g, '-')) === id);
        } else {
            const allItems = [].concat(...Object.values(contentData).flatMap(category => {
                if (Array.isArray(category)) return category;
                return (category && Object.values(category).flat()) || [];
            }));
            item = allItems.find(i => encodeURIComponent(i.title.replace(/\s+/g, '-')) === id);
        }
        return item;
    }

    window.addEventListener('hashchange', handleUrlHash);
    
    fetchContentData();
    
    document.getElementById('searchInput').addEventListener('input', (e) => {
        const query = e.target.value.toLowerCase();
        const allItems = [].concat(...Object.values(contentData).flatMap(category => {
            if (Array.isArray(category)) return category;
            return (category && Object.values(category).flat()) || [];
        }));
        const filteredItems = allItems.filter(item => item.title.toLowerCase().includes(query) || item.description.toLowerCase().includes(query));
        const searchResultsContainer = document.getElementById('home');
        searchResultsContainer.innerHTML = '';
        if (filteredItems.length > 0) {
            filteredItems.forEach(item => {
                const itemTab = Object.keys(contentData).find(key => {
                    const subcategories = contentData[key];
                    if (Array.isArray(subcategories)) {
                        return subcategories.some(i => i.title === item.title);
                    }
                    return subcategories && Object.values(subcategories).flat().some(i => i.title === item.title);
                });
                let itemSubtab = null;
                if (itemTab && !Array.isArray(contentData[itemTab])) {
                    itemSubtab = Object.keys(contentData[itemTab]).find(key => contentData[itemTab][key].some(i => i.title === item.title));
                }
                searchResultsContainer.innerHTML += createItemCard(item, itemTab, itemSubtab);
            });
        } else {
            searchResultsContainer.innerHTML = '<div class="text-center text-gray-500 dark:text-gray-400 p-8">No results found.</div>';
        }
        document.querySelectorAll('.tab-content').forEach(el => el.classList.add('hidden'));
        searchResultsContainer.classList.remove('hidden');
        document.querySelectorAll('.lazy-image').forEach(img => imageObserver.observe(img));
    });

    document.getElementById('back-to-home-btn').addEventListener('click', () => {
        const params = new URLSearchParams(window.location.hash.substring(1));
        const currentTab = params.get('tab') || 'home';
        const currentSubtab = params.get('subtab') || null;
        if (currentSubtab) {
            window.location.hash = `page=tab&tab=${currentTab}&subtab=${currentSubtab}`;
        } else {
            window.location.hash = `page=tab&tab=${currentTab}`;
        }
    });

    document.getElementById('close-locker-btn').addEventListener('click', () => {
        const params = new URLSearchParams(window.location.hash.substring(1));
        const currentTab = params.get('tab') || 'home';
        const currentId = params.get('id');
        const currentSubtab = params.get('subtab') || null;
        if (currentSubtab) {
            window.location.hash = `page=details&tab=${currentTab}&id=${currentId}&subtab=${currentSubtab}`;
        } else {
            window.location.hash = `page=details&tab=${currentTab}&id=${currentId}`;
        }
    });
    
    // Dark/Light Mode toggle
    const themeToggleBtn = document.getElementById('themeToggle');
    const sunIcon = document.getElementById('sunIcon');
    const moonIcon = document.getElementById('moonIcon');
    const body = document.body;

    const isDarkMode = localStorage.getItem('darkMode');
    if (isDarkMode === null || isDarkMode === 'true') {
        body.classList.add('dark');
        sunIcon.classList.remove('hidden');
        moonIcon.classList.add('hidden');
    } else {
        body.classList.remove('dark');
        sunIcon.classList.add('hidden');
        moonIcon.classList.remove('hidden');
    }

    themeToggleBtn.addEventListener('click', () => {
        body.classList.toggle('dark');
        const isDark = body.classList.contains('dark');
        localStorage.setItem('darkMode', isDark);
        sunIcon.classList.toggle('hidden', !isDark);
        moonIcon.classList.toggle('hidden', isDark);
    });
});