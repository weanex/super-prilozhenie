const UIManager = (() => {
    // DOM элементы
    const welcomeScreen = document.getElementById('welcome-screen');
    const mainApp = document.getElementById('main-app');
    const greetingSpan = document.getElementById('greeting-message');
    const artworksGrid = document.getElementById('artworks-grid');
    const categorySelect = document.getElementById('category-select');
    const sortSelect = document.getElementById('sort-select');
    const searchInput = document.getElementById('search-input');
    const totalCountSpan = document.getElementById('total-count');
    const deptsCountSpan = document.getElementById('depts-count');
    
    let currentArtworks = [];       
    let displayedArtworks = [];      
    let userName = '';

    // Отрисовка карточек 
    function renderArtworks(artworks) {
        if (!artworks.length) {
            artworksGrid.innerHTML = '<div class="loading-spinner">😔 Ничего не найдено. Попробуйте другую категорию.</div>';
            return;
        }
        
        artworksGrid.innerHTML = artworks.map(art => `
            <div class="art-card" data-id="${art.objectID}">
                <img class="art-card-img" src="${art.primaryImageSmall || art.primaryImage}" alt="${art.title}" loading="lazy" onerror="this.src='https://via.placeholder.com/300x200?text=No+Image'">
                <div class="art-card-info">
                    <div class="art-card-department">${art.department || 'Неизвестный отдел'}</div>
                    <div class="art-card-title">${art.title ? art.title.substring(0, 70) : 'Без названия'}</div>
                </div>
            </div>
        `).join('');
        
        
        const stats = DataProcessor.getStats(artworks);
        totalCountSpan.textContent = stats.total;
        deptsCountSpan.textContent = stats.departments;
    }

    //  функция обновления UI (фильтры + сортировка)
    function refreshDisplay() {
        if (!currentArtworks.length) return;
        
        let filtered = [...currentArtworks];
        // 1. Фильтр по категории
        const selectedDept = categorySelect.value;
        filtered = DataProcessor.filterByDepartment(filtered, selectedDept);
        // 2. Фильтр по поиску
        const searchTerm = searchInput.value;
        filtered = DataProcessor.filterBySearch(filtered, searchTerm);
        // 3. Сортировка
        const sortType = sortSelect.value;
        filtered = DataProcessor.sortArtworks(filtered, sortType);
        
        displayedArtworks = filtered;
        renderArtworks(displayedArtworks);
    }

    //  инициализация фильтров
    async function loadAndInit(user) {
        try {
            artworksGrid.innerHTML = '<div class="loading-spinner">🖼️ Загружаем шедевры со всего мира...</div>';
            const artworks = await MetAPI.loadGallery();
            currentArtworks = artworks;
            
            
            const departments = DataProcessor.getUniqueDepartments(currentArtworks);
            categorySelect.innerHTML = departments.map(dept => `<option value="${dept}">${dept === 'all' ? 'Все категории' : dept}</option>`).join('');
            
            refreshDisplay();
        } catch (error) {
            console.error(error);
            artworksGrid.innerHTML = `<div class="loading-spinner">❌ Ошибка загрузки: ${error.message}. Проверьте соединение или перезагрузите страницу.</div>`;
        }
    }

    
    function showMainApp(name) {
        userName = name;
        greetingSpan.textContent = `Привет, ${userName}!`;  // Требование №5
        welcomeScreen.classList.add('hidden');
        mainApp.classList.remove('hidden');
        loadAndInit(userName);
    }

    
    function bindEvents() {
        const welcomeForm = document.getElementById('welcome-form');
        welcomeForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const nameInput = document.getElementById('user-name-input');
            const name = nameInput.value.trim();
            if (name) {
                localStorage.setItem('artViewerName', name);
                showMainApp(name);
            }
        });
        
        // Автоподстановка имени из localStorage при повторном визите
        const savedName = localStorage.getItem('artViewerName');
        if (savedName) {
            document.getElementById('user-name-input').value = savedName;
        }

        
        categorySelect.addEventListener('change', () => refreshDisplay());
        sortSelect.addEventListener('change', () => refreshDisplay());
        searchInput.addEventListener('keyup', (e) => refreshDisplay()); // keyup + change
    }

    return { bindEvents, showMainApp };
})();