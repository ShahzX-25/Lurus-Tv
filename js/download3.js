document.addEventListener('DOMContentLoaded', () => {
    const params = new URLSearchParams(window.location.search);
    const id = params.get("id");
    const qualityParam = params.get("q");
    const epIndex = params.get("ep");
    const seasonNum = params.get("season"); // <-- Season URL se liya

    const titleEl = document.getElementById('final-title');
    const qualityEl = document.getElementById('final-quality');
    const downloadBtn = document.getElementById('direct-link');

    if (id && typeof movies !== 'undefined') {
        const movie = movies.find(m => String(m.id) === String(id));

        if (movie) {
            titleEl.innerText = movie.title;
            qualityEl.innerText = `Quality: ${qualityParam || 'HD'}`;

            let finalURL = "#";

            if (movie.type === "show" || movie.type === "anime") {
                // 🔥 FIX: Season 1 ke bajaye select kiya gaya season dhundo
                const selectedSeason = movie.seasons.find(s => String(s.seasonNumber) === String(seasonNum)) || movie.seasons[0];

                if (epIndex) {
                    // Episode Wise Link
                    if (selectedSeason.episodes[epIndex - 1]) {
                        const currentEp = selectedSeason.episodes[epIndex - 1];
                        finalURL = currentEp.links[qualityParam] || currentEp.links["720p"] || "#";
                        titleEl.innerText += ` - S${selectedSeason.seasonNumber} EP${epIndex}`;
                    }
                } else {
                    // Full Season Zip Link
                    const foundQual = selectedSeason.qualities?.find(q => q.name === qualityParam) || selectedSeason.qualities?.[0];
                    if (foundQual) {
                        finalURL = foundQual.link;
                        qualityEl.innerText = `Quality: ${foundQual.name} (${foundQual.size})`;
                    }
                }
            }
            else if (movie.qualities && movie.qualities.length > 0) {
                const foundQuality = movie.qualities.find(q => q.name === qualityParam);
                if (foundQuality) {
                    finalURL = foundQuality.link;
                    qualityEl.innerText = `Quality: ${foundQuality.name} (${foundQuality.size})`;
                } else {
                    finalURL = movie.qualities[0].link;
                }
            }

            if (downloadBtn && finalURL && finalURL !== "#") {
                downloadBtn.href = finalURL;
                downloadBtn.setAttribute('target', '_blank');
                downloadBtn.setAttribute('rel', 'noopener noreferrer');
                downloadBtn.setAttribute('download', '');
                downloadBtn.innerText = "Download Now";
                downloadBtn.style.pointerEvents = "auto";
            } else if (downloadBtn) {
                downloadBtn.innerText = "Link Not Available";
                downloadBtn.style.background = "gray";
                downloadBtn.style.pointerEvents = "none";
            }
        }
    }
});