const searchInput = document.getElementById('search-input');
const resultsContainer = document.getElementById('search-results-container'); // ID theek kar di
const emptyState = document.getElementById('empty-state');

// Search function
function performSearch(query) {
    resultsContainer.innerHTML = ""; // Purane results saaf karo

    if (query.trim().length < 2) {
        emptyState.style.display = "none";
        return;
    }

    const filtered = movies.filter(item =>
        item.title.toLowerCase().includes(query.toLowerCase()) ||
        item.type.toLowerCase().includes(query.toLowerCase())
    );

    if (filtered.length > 0) {
        emptyState.style.display = "none";
        filtered.forEach(item => {
            const card = document.createElement('div');
            card.className = 'search-card'; // Teri CSS wali class
            card.innerHTML = `
                <a href="watch.html?id=${item.id}">
                    <img src="${item.image}" alt="${item.title}">
                    <h3>${item.title}</h3>
                </a>
            `;
            resultsContainer.appendChild(card);
        });
    } else {
        emptyState.style.display = "block";
    }
}

// Event listener
searchInput.addEventListener('input', (e) => {
    performSearch(e.target.value);
});

document.addEventListener('DOMContentLoaded', () => {
    const menuBtn = document.getElementById('menuBtn'); // Navbar wala icon
    const sidebar = document.getElementById('sidebar');
    const overlay = document.getElementById('overlay');
    const closeMenu = document.getElementById('closeMenu');

    if (menuBtn) {
        menuBtn.onclick = (e) => {
            e.preventDefault();
            sidebar.classList.add('active');
            overlay.classList.add('active');
        };
    }

    const closeAll = () => {
        sidebar.classList.remove('active');
        overlay.classList.remove('active');
    };

    if (closeMenu) closeMenu.onclick = closeAll;
    if (overlay) overlay.onclick = closeAll;
});