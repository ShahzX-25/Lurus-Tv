document.addEventListener('DOMContentLoaded', () => {
    const params = new URLSearchParams(window.location.search);
    const id = params.get("id");

    const posterImg = document.getElementById('dl-poster');
    const titleText = document.getElementById('dl-title');
    const movieTable = document.getElementById('movie-links');
    const showExtras = document.getElementById('show-extras');
    const episodeTable = document.getElementById('episode-links');

    const seasonContainer = document.createElement('div');
    seasonContainer.id = "season-btn-wrapper";
    seasonContainer.style.cssText = "display:flex; gap:10px; margin-bottom:20px; flex-wrap:wrap;";
    if (showExtras) showExtras.parentNode.insertBefore(seasonContainer, showExtras);

    if (typeof movies !== 'undefined' && id) {
        const item = movies.find(m => String(m.id) === String(id));

        if (item) {
            if (posterImg) posterImg.src = item.image || "";
            if (titleText) titleText.innerText = item.title || "Unknown Title";

            // --- NAYA LOGIC: Yaad rakho user ne pichli baar kaunsa season khola tha ---
            const lastSeasonKey = `last_season_${id}`;
            let savedSeasonIndex = sessionStorage.getItem(lastSeasonKey) || 0;
            // index hamesha number hona chahiye
            savedSeasonIndex = parseInt(savedSeasonIndex);

            const updateSeasonUI = (seasonIndex) => {
                // Pehle index ko save karlo taaki wapas aane par yaad rahe
                sessionStorage.setItem(lastSeasonKey, seasonIndex);

                const selectedSeason = item.seasons[seasonIndex];

                if (movieTable) {
                    let tableHTML = "";
                    const currentQualities = selectedSeason.qualities || item.qualities;
                    if (currentQualities && currentQualities.length > 0) {
                        currentQualities.forEach(q => {
                            tableHTML += `
                                <tr>
                                    <td>${q.name}</td>
                                    <td>${q.size || "N/A"}</td>
                                    <td><a href="download1.html?id=${id}&q=${encodeURIComponent(q.name)}&season=${selectedSeason.seasonNumber}" class="dl-btn">Get Link</a></td>
                                </tr>`;
                        });
                    } else {
                        tableHTML = "<tr><td colspan='3'>Links Updating Soon...</td></tr>";
                    }
                    movieTable.innerHTML = tableHTML;
                }

                let episodeHTML = "";
                selectedSeason.episodes.forEach((ep, index) => {
                    let epNumber = index + 1;
                    let buttonsHTML = "";
                    if (ep.links) {
                        Object.keys(ep.links).forEach(quality => {
                            buttonsHTML += `<a href="download1.html?id=${id}&season=${selectedSeason.seasonNumber}&ep=${epNumber}&q=${quality}" class="dl-btn" style="margin-right:5px; margin-bottom:5px; display:inline-block;">Download ${quality}</a>`;
                        });
                    } else {
                        buttonsHTML = "<span>No Links</span>";
                    }
                    episodeHTML += `
                        <tr>
                            <td>Episode ${epNumber}: ${ep.title}</td>
                            <td>${buttonsHTML}</td>
                        </tr>`;
                });
                if (episodeTable) episodeTable.innerHTML = episodeHTML;
            };

            if ((item.type === "show" || item.type === "anime") && item.seasons && item.seasons.length > 0) {
                if (showExtras) showExtras.style.display = "block";
                item.seasons.forEach((se, idx) => {
                    const sBtn = document.createElement('button');
                    sBtn.innerText = `Season ${se.seasonNumber}`;
                    sBtn.className = "dl-btn";
                    sBtn.style.cursor = "pointer";

                    // 🔥 UPDATE: Jo saved index hai us button ko highlight karo
                    sBtn.style.opacity = idx === savedSeasonIndex ? "1" : "0.6";

                    sBtn.onclick = () => {
                        const allBtns = seasonContainer.querySelectorAll('button');
                        allBtns.forEach(b => b.style.opacity = "0.6");
                        sBtn.style.opacity = "1";
                        updateSeasonUI(idx);
                    };
                    seasonContainer.appendChild(sBtn);
                });

                // 🔥 UPDATE: Default (0) ke bajaye saved season load karo
                updateSeasonUI(savedSeasonIndex);
            } else {
                if (movieTable) {
                    let tableHTML = "";
                    if (item.qualities && item.qualities.length > 0) {
                        item.qualities.forEach(q => {
                            tableHTML += `<tr><td>${q.name}</td><td>${q.size || "N/A"}</td><td><a href="download1.html?id=${id}&q=${encodeURIComponent(q.name)}" class="dl-btn">Get Link</a></td></tr>`;
                        });
                        movieTable.innerHTML = tableHTML;
                    }
                }
            }
        }
    }
});