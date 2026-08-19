const urlParams = new URLSearchParams(window.location.search);
const movieId = urlParams.get('id');
const quality = urlParams.get('q');
const episode = urlParams.get('ep');
const season = urlParams.get('season'); // <-- Season receive kiya

function scrollToBottom() {
    window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
}

window.onscroll = function () {
    if ((window.innerHeight + window.scrollY) >= document.body.offsetHeight - 100) {
        const btn = document.getElementById('real-continue-btn');
        const msg = document.getElementById('wait-msg');
        if (btn) btn.style.display = 'inline-block';
        if (msg) msg.style.display = 'none';
    }
};

function finishDownload() {
    if (movieId) {
        let finalPageURL = `download3.html?id=${movieId}`;
        if (quality) finalPageURL += `&q=${quality}`;
        if (episode) finalPageURL += `&ep=${episode}`;
        if (season) finalPageURL += `&season=${season}`; // <-- Season aage bheja
        window.location.href = finalPageURL;
    } else {
        alert("Bhai, Movie ID miss ho gayi! Wapas try kar.");
        window.location.href = "index.html";
    }
}