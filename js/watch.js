const params = new URLSearchParams(window.location.search);
const id = params.get("id");

// data.js se movie find karna
const movie = movies.find(item => String(item.id).toLowerCase() === String(id).toLowerCase());

if (movie) {
    // 1. Basic details set karna
    document.getElementById("title").textContent = movie.title;
    document.title = movie.title;
    document.getElementById("description").textContent = movie.description;

    // 🔥 CHANGE YAHAN HAI: Horizontal Banner load karega agar available hai
    // Agar data.js mein 'banner' nahi mila, toh 'image' (vertical) dikhayega
    // 🔥 SMART IMAGE SWAP: Desktop pe Banner, Mobile pe Poster
    const posterImg = document.getElementById("poster");
    if (posterImg) {
        // Function jo screen check karega
        const updateImage = () => {
            if (window.innerWidth <= 768) {
                // Agar mobile hai (768px se chota), toh Poster dikhao
                posterImg.src = movie.image;
                posterImg.style.aspectRatio = "2/3"; // Vertical shape
                posterImg.style.objectFit = "cover";
            } else {
                // Agar desktop hai, toh Banner dikhao
                posterImg.src = movie.banner || movie.image;
                posterImg.style.aspectRatio = "16/9"; // Horizontal shape
                posterImg.style.objectFit = "cover";
            }
        };

        // Pehli baar load hote hi check karega
        updateImage();

        // Agar user screen rotate kare ya resize kare, tab bhi update hoga
        window.onresize = updateImage;
    }

    // 2. Year, Type, Duration set karna
    const infoList = document.querySelector(".watching ul").children;
    if (infoList.length >= 3) {
        infoList[0].textContent = movie.year || "2026";
        infoList[1].textContent = movie.type;
        infoList[2].textContent = movie.duration;
    }

    // 🔥 NAYA RATING LOGIC YAHAN ADD KARO
    const ratingLabel = document.getElementById("imdb-rating");
    const ratingLi = document.getElementById("rating-li");

    if (movie.imdb) {
        ratingLabel.textContent = movie.imdb + "/10";
        ratingLi.style.display = "flex"; // Agar rating hai toh dikhao
    } else {
        ratingLi.style.display = "none"; // Agar rating nahi hai toh gayab kar do
    }

    // 🔥 SMART CHECK: Kya ye series hai (Show ya Anime)?
    const isSeries = movie.type.toLowerCase() === "show" || movie.type.toLowerCase() === "anime";

    // 3. EPISODES BUTTON LOGIC
    const episodesBtn = document.getElementById("episodesBtn");
    if (episodesBtn) {
        if (isSeries) {
            episodesBtn.style.display = "inline-block";
            episodesBtn.parentElement.href = `episodes.html?id=${movie.id}`;
        } else {
            episodesBtn.style.display = "none";
        }
    }

    // 4. WATCH BUTTON LINK
    const watchLink = document.getElementById("watchLink");
    if (watchLink) {
        if (isSeries) {
            watchLink.href = `episodes.html?id=${movie.id}`;
        } else {
            watchLink.href = `player.html?id=${movie.id}`;
        }
    }

    // 5. 🔥 DYNAMIC DOWNLOAD BUTTON
    const downloadBtn = document.getElementById("downloadBtn");
    if (downloadBtn) {
        downloadBtn.onclick = (e) => {
            e.preventDefault();
            window.location.href = `download-selection.html?id=${movie.id}`;
        };
    }

    // 6. 🔥 MORE LIKE THIS (STRICT TYPE + CATEGORY LOGIC)
    const moreContainer = document.querySelector(".ccards");
    if (moreContainer) {
        moreContainer.innerHTML = "";

        const currentType = String(movie.type).toLowerCase();
        const currentCats = Array.isArray(movie.category) ? movie.category : [movie.category];

        let sameTypeItems = movies.filter(item =>
            String(item.id).toLowerCase() !== String(movie.id).toLowerCase() &&
            String(item.type).toLowerCase() === currentType
        );

        let matchCategory = sameTypeItems.filter(item => {
            const itemCats = Array.isArray(item.category) ? item.category : [item.category];
            return itemCats.some(cat => currentCats.includes(cat));
        });

        let otherOfType = sameTypeItems.filter(item => !matchCategory.includes(item));

        const finalSelection = [...matchCategory, ...otherOfType].slice(0, 11);

        finalSelection.forEach(item => {
            const card = `
                <div>
                    <a href="watch.html?id=${item.id}">
                        <img src="${item.image}" alt="${item.title}">
                    </a>
                </div>
            `;
            moreContainer.innerHTML += card;
        });
    }
} else {
    console.error("Movie/Show not found!");
}

document.addEventListener('DOMContentLoaded', () => {
    const menuBtn = document.getElementById('menuBtn');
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