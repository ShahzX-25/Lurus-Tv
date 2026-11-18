const params = new URLSearchParams(window.location.search);
const showId = params.get("id");
const urlSeason = params.get("s") ? parseInt(params.get("s")) : 1;
const resumeE = params.get("resumeE");

const show = movies.find(m => m.id === showId);

if (show && (show.type === "show" || show.type === "anime")) {
    const titleEl = document.getElementById("title");
    const descEl = document.getElementById("description");
    const seasonNav = document.getElementById("season-buttons-container");
    const poster = document.getElementById("player-poster");

    titleEl.textContent = show.title;
    if (descEl) descEl.textContent = show.description || "No description available.";
    if (poster) poster.style.backgroundImage = `url(${show.banner})`;

    if (show.seasons && show.seasons.length > 0) {
        seasonNav.innerHTML = "";
        show.seasons.forEach((season, index) => {
            const btn = document.createElement("button");
            btn.innerText = `Season ${season.seasonNumber}`;
            btn.tabIndex = 0;
            btn.className = (index + 1) === urlSeason ? "season-btn active" : "season-btn";

            btn.onclick = () => {
                document.querySelectorAll('.season-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                loadEpisodes(index);
                const newUrl = `${window.location.pathname}?id=${showId}&s=${index + 1}`;
                window.history.pushState({ path: newUrl }, '', newUrl);
            };
            seasonNav.appendChild(btn);
        });

        loadEpisodes(urlSeason - 1);
    }
}

// 🔥 NAYA FUNCTION: Jo Title aur Poster Click ko sahi karega
function updateMainUI(seasonIdx, epIdx) {
    const playingText = document.getElementById("playing-text");
    const poster = document.getElementById("player-poster");
    const embedPlayer = document.getElementById("embed-player");

    const seasonData = show.seasons[seasonIdx];
    const episode = seasonData.episodes[epIdx];
    const displayS = seasonData.seasonNumber;

    // UI Update karo
    playingText.innerText = `Ready: S${displayS} E${epIdx + 1} - ${episode.title}`;

    // Poster click logic (Ab ye sahi episode chalayega)
    poster.onclick = () => {
        poster.style.display = "none";
        embedPlayer.src = `player.html?id=${showId}&s=${seasonIdx + 1}&e=${epIdx + 1}&snm=${displayS}`;
        playingText.innerText = `Now Playing: S${displayS} E${epIdx + 1} - ${episode.title}`;
    };
}

function loadEpisodes(seasonIdx) {
    const container = document.getElementById("episodes-container");
    container.innerHTML = "";

    if (!show.seasons[seasonIdx]) return;
    const episodes = show.seasons[seasonIdx].episodes;
    const displayS = show.seasons[seasonIdx].seasonNumber;

    // Default: Pehle episode ki details dikhao
    updateMainUI(seasonIdx, 0);

    episodes.forEach((ep, i) => {
        const epCard = document.createElement("div");
        epCard.className = "ep-card";
        epCard.tabIndex = 0;

        // ✅ RESUME LOGIC
        if (resumeE && parseInt(resumeE) === (i + 1)) {
            epCard.classList.add("resume-highlight");

            // Poster aur Title ko Episode 7 (ya jo bhi hai) par set karo
            updateMainUI(seasonIdx, i);

            // 🔥 AUTO-PLAY LOGIC: User ke aate hi video start kar do
            setTimeout(() => {
                const poster = document.getElementById("player-poster");
                if (poster && poster.style.display !== "none") {
                    poster.click(); // Bada play button apne aap daba do
                    console.log("Auto-playing resumed episode...");
                }
            }, 1200); // 1.2 second wait taaki page aur highlight settle ho jaye

            // 🔥 SCROLL FIX: Jo page ko bilkul nahi hilne dega
            setTimeout(() => {
                const isMobile = window.innerWidth <= 768;

                if (isMobile) {
                    // Mobile par page scroll ki bajaye sirf container ko scroll karo
                    const scrollContainer = document.getElementById("episodes-container");
                    if (scrollContainer) {
                        // Card ki position nikalo container ke hisab se
                        const cardTop = epCard.offsetTop;
                        // Container ko card tak scroll kar do bina page hilaaye
                        scrollContainer.scrollTo({
                            top: cardTop - 50, // thoda gap upar se
                            behavior: "smooth"
                        });
                    }
                } else {
                    // Desktop/TV ke liye wahi center wala
                    epCard.scrollIntoView({ behavior: "smooth", block: "center" });
                }
                epCard.focus();
            }, 600);
        }

        epCard.onkeydown = (e) => { if (e.key === "Enter") epCard.click(); };
        epCard.onfocus = () => { epCard.scrollIntoView({ behavior: "smooth", block: "nearest" }); };

        epCard.onclick = () => {
            // 1. UI update karo
            updateMainUI(seasonIdx, i);

            // 2. Poster hide karo aur player source set karo
            const embedPlayer = document.getElementById("embed-player");
            const poster = document.getElementById("player-poster");
            const displayS = show.seasons[seasonIdx].seasonNumber;

            poster.style.display = "none";

            // 🔥 ASLI CHANGE: URL ke aakhir mein '&new=true' add kiya hai
            embedPlayer.src = `player.html?id=${showId}&s=${seasonIdx + 1}&e=${i + 1}&snm=${displayS}&new=true`;

            // 3. Page top par scroll karo
            window.scrollTo({ top: 0, behavior: 'smooth' });
        };

        epCard.innerHTML = `
            <div class="ep-thumb"><img src="${ep.thumbnail || show.image}"></div>
            <div class="ep-info">
                <h3>${ep.title}</h3>
                <span>S${displayS} • E${i + 1}</span>
            </div>
        `;
        container.appendChild(epCard);
    });
}