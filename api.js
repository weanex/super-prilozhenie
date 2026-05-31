const MetAPI = (() => {
    const BASE_URL = 'https://collectionapi.metmuseum.org/public/collection/v1';
    
    // Получение списка ID объектов по ключевому слову (красивые виды / пейзажи)
    async function searchArtworks(query = 'landscape') {
        try {
            const response = await fetch(`${BASE_URL}/search?hasImages=true&q=${encodeURIComponent(query)}`);
            if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
            const data = await response.json();
            // Возвращаем только первые 50 объектов для производительности
            return data.objectIDs ? data.objectIDs.slice(0, 50) : [];
        } catch (error) {
            console.error('Ошибка поиска:', error);
            throw new Error('Не удалось загрузить список произведений');
        }
    }

    // Получение детальной информации об одном объекте
    async function fetchArtworkDetails(objectID) {
        try {
            const response = await fetch(`${BASE_URL}/objects/${objectID}`);
            if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
            const data = await response.json();
            return data;
        } catch (error) {
            console.error(`Ошибка загрузки объекта ${objectID}:`, error);
            return null; // если один объект не загрузился, пропускаем его
        }
    }

    // Основная функция: загружаем список шедевров
    async function loadGallery() {
        const ids = await searchArtworks('landscape');
        if (!ids.length) throw new Error('Нет изображений по запросу');
        
        // Загружаем детали параллельно (но с ограничением, чтобы не перегружать API)
        const chunkSize = 10;
        const artworks = [];
        for (let i = 0; i < ids.length; i += chunkSize) {
            const chunk = ids.slice(i, i + chunkSize);
            const chunkResults = await Promise.all(chunk.map(id => fetchArtworkDetails(id)));
            artworks.push(...chunkResults.filter(art => art && art.primaryImage)); // только с реальным изображением
        }
        return artworks;
    }

    return { loadGallery };
})();

// Модуль для работы с данными (сортировка, фильтрация, статистика)
const DataProcessor = (() => {
    // Сортировка (требование №8)
    function sortArtworks(artworks, criteria) {
        const copy = [...artworks];
        switch(criteria) {
            case 'title_asc':
                return copy.sort((a,b) => (a.title || '').localeCompare(b.title || ''));
            case 'title_desc':
                return copy.sort((a,b) => (b.title || '').localeCompare(a.title || ''));
            default:
                return copy;
        }
    }

    // Фильтрация по отделу / категории
    function filterByDepartment(artworks, departmentName) {
        if (!departmentName || departmentName === 'all') return artworks;
        return artworks.filter(art => art.department === departmentName);
    }
    
    // Фильтрация по поиску в названии
    function filterBySearch(artworks, searchText) {
        if (!searchText) return artworks;
        const lowerQuery = searchText.toLowerCase();
        return artworks.filter(art => art.title && art.title.toLowerCase().includes(lowerQuery));
    }

    // Статистика (количество, уникальные отделы)
    function getStats(artworks) {
        const uniqueDepts = new Set(artworks.map(art => art.department).filter(Boolean));
        return {
            total: artworks.length,
            departments: uniqueDepts.size,
        };
    }

    // Получение уникальных категорий (для select)
    function getUniqueDepartments(artworks) {
        const depts = artworks.map(art => art.department).filter(Boolean);
        return ['all', ...new Set(depts)];
    }

    return { sortArtworks, filterByDepartment, filterBySearch, getStats, getUniqueDepartments };
})();