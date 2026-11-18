const params = new URLSearchParams(window.location.search);
const category = params.get("category");

const container = document.getElementById("movies-container");
const title = document.getElementById("category-title");

/* category ko format karna */

function formatCategory(text) {
  return text
    .replace(/([A-Z])/g, " $1")
    .replace(/\b\w/g, c => c.toUpperCase());
}

title.innerText = formatCategory(category);

/* movies show - Easy Date/Time Sorting */

// 1. Pehle category filter karo
let filteredContent = movies.filter(movie => movie.category.includes(category));

// 2. 🔥 SUPER SORTING LOGIC:
// Ye logic tumhari likhi hui date "2026-04-24 16:44" ko check karega
filteredContent.sort((a, b) => {
  // Agar kisi mein date nahi hai, toh usey purana (0) maan lo
  const dateA = a.updatedAt ? new Date(a.updatedAt.replace(/-/g, "/")) : new Date(0);
  const dateB = b.updatedAt ? new Date(b.updatedAt.replace(/-/g, "/")) : new Date(0);

  return dateB - dateA; // Nayi date/time upar, purani niche
});

// 3. Ab loop chalao aur cards dikhao
filteredContent.forEach(movie => {
  const card = document.createElement("div");
  card.classList.add("movie-card");

  card.innerHTML = `
      <a href="watch.html?id=${movie.id}">
        <img src="${movie.image}" alt="${movie.title}">
      </a>
    `;

  container.appendChild(card);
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