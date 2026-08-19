const params = new URLSearchParams(window.location.search);
const id = params.get("id");
const s = params.get("s"); // Season number from URL
const displaySeason = params.get("snm") || s;
const e = params.get("e"); // Episode number from URL

let currentVideo = movies.find(movie => movie.id == id);

// --- MODIFIED DATA LOADING LOGIC ---
if (!currentVideo) {
    alert("Video not available");
    window.location.href = "index.html";
}

let linksToUse = null;

// 1. Logic for SHOWS (Seasons/Episodes)
if ((currentVideo.type === "show" || currentVideo.type === "anime") && currentVideo.seasons) {
    const sIdx = s ? parseInt(s) - 1 : 0;
    const eIdx = e ? parseInt(e) - 1 : 0;

    try {
        const episodeData = currentVideo.seasons[sIdx].episodes[eIdx];
        linksToUse = episodeData.links;
    } catch (err) {
        console.error("Episode or Season not found in data.js");
    }
}
// 2. Logic for MOVIES
else {
    linksToUse = currentVideo.link;
}

if (!linksToUse) {
    alert("Movie abhi Watching ke liye available nahie hai Please download kar ke dekhen😌!");
    window.location.href = "index.html";
}

const video = document.getElementById("videoPlayer");
const playPause = document.getElementById("playPause");
const progress = document.getElementById("progress");
const timeDisplay = document.getElementById("timeDisplay");
const volume = document.getElementById("volume");
const fullscreen = document.getElementById("fullscreen");
const seekBack = document.getElementById("seekBack");
const seekForward = document.getElementById("seekForward");
const settingsBtn = document.getElementById("settingsBtn");
const settingsMenu = document.getElementById("settingsMenu");
const container = document.getElementById("videoContainer");
const videoTitle = document.getElementById("videoTitle");
const closeBtn = document.querySelector(".close-btn");
const loader = document.getElementById("loader");
const currentQualityLabel = document.getElementById("currentQuality");
const currentSpeedLabel = document.getElementById("currentSpeed");
const qualityOption = document.getElementById("qualityOption");
const speedOption = document.getElementById("speedOption");
const speakerIcon = document.querySelector(".volume-container .control-btn");

const qualities = Object.keys(linksToUse);
const initialQuality = linksToUse["1080p"] ? "1080p" : qualities[0];

video.src = linksToUse[initialQuality];
currentQualityLabel.textContent = initialQuality;

if (currentVideo.type === "show" || currentVideo.type === "anime") {
    const finalSeasonLabel = displaySeason || s || 1;
    videoTitle.textContent = `${currentVideo.title} - S${finalSeasonLabel} E${e || 1}`;
}
else {
    videoTitle.textContent = currentVideo.title || currentVideo.name;
}

if (closeBtn) {
    if (currentVideo.type === "show" || currentVideo.type === "anime") {
        closeBtn.style.display = "none";
    }
    else {
        closeBtn.style.display = "block";
        closeBtn.onclick = () => {
            window.location.replace(`watch.html?id=${id}`);
        };
    }
}

/* --- 1. SMART ROTATE & FULLSCREEN LOGIC --- */
const toggleFullscreen = async () => {
    try {
        if (!document.fullscreenElement) {
            await container.requestFullscreen();
            if (/Mobi|Android|iPhone|iPad/i.test(navigator.userAgent)) {
                if (screen.orientation && screen.orientation.lock) {
                    await screen.orientation.lock('landscape').catch(() => { });
                }
            }
        } else {
            document.exitFullscreen();
        }
    } catch (err) { console.log(err); }
};

fullscreen.onclick = (e) => { e.stopPropagation(); toggleFullscreen(); };

/* --- 2. PLAY / PAUSE LOGIC --- */
const togglePlay = () => {
    if (video.paused) {
        video.play();
        playPause.textContent = "⏸";
        if (/Mobi|Android|iPhone|iPad/i.test(navigator.userAgent) && !document.fullscreenElement) {
            toggleFullscreen();
        }
    } else {
        video.pause();
        playPause.textContent = "▶";
    }
};

playPause.onclick = (e) => { e.stopPropagation(); togglePlay(); };

container.onclick = (e) => {
    const isMobileOrTablet = /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent) || window.innerWidth <= 1024;
    if (isMobileOrTablet) { showControls(); }
    else {
        if (e.target === video || e.target.classList.contains('overlay')) { togglePlay(); }
    }
};

video.play().then(() => { playPause.textContent = "⏸"; }).catch(() => { playPause.textContent = "▶"; });

/* --- 3. LOADING & PROGRESS LOGIC (UPDATED FOR HOURS) --- */
video.onwaiting = () => { loader.style.display = "block"; };
video.onplaying = () => { loader.style.display = "none"; };
video.oncanplay = () => { loader.style.display = "none"; };

// 🔥 FIXED FORMAT TIME FUNCTION
function formatTime(time) {
    if (!time || isNaN(time)) return "00:00";
    const h = Math.floor(time / 3600);
    const m = Math.floor((time % 3600) / 60);
    const s = Math.floor(time % 60);

    // Agar 1 ghante se kam hai toh MM:SS dikhao, varna H:MM:SS
    if (h > 0) {
        return h + ":" + String(m).padStart(2, '0') + ":" + String(s).padStart(2, '0');
    } else {
        return String(m).padStart(2, '0') + ":" + String(s).padStart(2, '0');
    }
}

video.ontimeupdate = () => {
    if (!isNaN(video.duration)) {
        progress.value = (video.currentTime / video.duration) * 100;
        // Time display update with Hour support
        timeDisplay.textContent = formatTime(video.currentTime) + " / " + formatTime(video.duration);
    }
};

progress.oninput = () => { video.currentTime = (progress.value / 100) * video.duration; };

/* --- 4. SEEKING --- */
seekBack.onclick = (e) => { e.stopPropagation(); video.currentTime -= 10; };
seekForward.onclick = (e) => { e.stopPropagation(); video.currentTime += 10; };

/* --- 5. VOLUME & MUTE LOGIC --- */
let savedVolume = 1;
const updateVolumeUI = () => {
    volume.value = video.volume;
    video.muted = video.volume === 0;
};

speakerIcon.onclick = (e) => {
    e.stopPropagation();
    if (video.volume > 0) { savedVolume = video.volume; video.volume = 0; }
    else { video.volume = savedVolume || 1; }
    updateVolumeUI();
};

volume.oninput = () => {
    video.volume = volume.value;
    if (video.volume > 0) savedVolume = video.volume;
    updateVolumeUI();
};

container.addEventListener('wheel', (e) => {
    e.preventDefault();
    video.volume = e.deltaY < 0 ? Math.min(1, video.volume + 0.05) : Math.max(0, video.volume - 0.05);
    updateVolumeUI();
    showControls();
}, { passive: false });

/* --- 6. SETTINGS (QUALITY & SPEED) --- */
settingsBtn.onclick = (e) => {
    e.stopPropagation();
    settingsMenu.style.display = settingsMenu.style.display === "flex" ? "none" : "flex";
};

qualityOption.onclick = (e) => {
    e.stopPropagation();
    let currentQ = currentQualityLabel.textContent.trim();
    let nextIdx = (qualities.indexOf(currentQ) + 1) % qualities.length;
    let newQuality = qualities[nextIdx];
    let time = video.currentTime;
    let wasPaused = video.paused;

    video.src = linksToUse[newQuality];
    video.load();
    video.currentTime = time;
    if (!wasPaused) video.play();
    currentQualityLabel.textContent = newQuality;
};

const speeds = [0.5, 1, 1.5, 2];
speedOption.onclick = (e) => {
    e.stopPropagation();
    let currentS = parseFloat(video.playbackRate);
    let nextIdx = (speeds.indexOf(currentS) + 1) % speeds.length;
    let newSpeed = speeds[nextIdx];
    video.playbackRate = newSpeed;
    currentSpeedLabel.textContent = newSpeed === 1 ? "Normal" : newSpeed + "x";
};

document.addEventListener("click", (e) => {
    if (!settingsMenu.contains(e.target) && !settingsBtn.contains(e.target)) {
        settingsMenu.style.display = "none";
    }
});

/* --- 7. KEYBOARD SHORTCUTS --- */
document.addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT') return;
    switch (e.key.toLowerCase()) {
        case ' ': case 'k': e.preventDefault(); togglePlay(); break;
        case 'f': toggleFullscreen(); break;
        case 'm':
            if (video.volume > 0) { savedVolume = video.volume; video.volume = 0; }
            else { video.volume = savedVolume || 1; }
            updateVolumeUI();
            break;
        case 'arrowright': case 'l': video.currentTime += 10; break;
        case 'arrowleft': case 'j': video.currentTime -= 10; break;
        case 'arrowup': e.preventDefault(); video.volume = Math.min(1, video.volume + 0.05); updateVolumeUI(); break;
        case 'arrowdown': e.preventDefault(); video.volume = Math.max(0, video.volume - 0.05); updateVolumeUI(); break;
    }
    showControls();
});

/* --- 8. SMART CONTROLS --- */
let hideTimeout;
function showControls() {
    container.classList.add("show-controls");
    container.style.cursor = "default";
    clearTimeout(hideTimeout);
    hideTimeout = setTimeout(() => {
        if (!video.paused) {
            container.classList.remove("show-controls");
            container.style.cursor = "none";
            settingsMenu.style.display = "none";
        }
    }, 3000);
}

container.onmousemove = showControls;
container.ontouchstart = showControls;

showControls();

/* --- CONTINUE WATCHING LOGIC (SMART FIX) --- */

video.addEventListener('loadedmetadata', () => {
    // 1. URL se check karo kya ye "New Click" hai
    const isNewEpisode = params.get("new") === "true";

    if (isNewEpisode) {
        // Agar naya episode manually select kiya hai, toh shuru se chalao
        video.currentTime = 0;
        console.log("Fresh Start: Starting from 00:00");
    } else {
        // Agar "Continue Watching" section se aaye ho, tabhi purana time load karo
        const savedData = JSON.parse(localStorage.getItem('continueWatching')) || {};
        if (savedData[id] && savedData[id].time) {
            video.currentTime = savedData[id].time;
            console.log("Resume Mode: Resuming from", savedData[id].time);
        }
    }
});

// Save karne ka logic (Isme koi change nahi, waisa hi rehne do)
video.addEventListener('timeupdate', () => {
    if (!video.duration) return;

    let savedData = JSON.parse(localStorage.getItem('continueWatching')) || {};

    if ((video.currentTime / video.duration) > 0.9) {
        delete savedData[id];
    } else if (video.currentTime > 10) {
        // --- NEW POSITION LOGIC ---
        // Purana data delete karo taaki naya insertion top pe aaye (Object behavior)
        if (savedData[id]) {
            delete savedData[id];
        }

        // Naya data insert karo
        savedData[id] = {
            id: id,
            title: currentVideo.title,
            image: currentVideo.banner || currentVideo.image,
            time: video.currentTime,
            duration: video.duration,
            type: currentVideo.type,
            s: params.get("s") || "1",
            e: params.get("e") || "1"
        };

        // --- LIMIT LOGIC (MAX 10) ---
        let keys = Object.keys(savedData);
        if (keys.length > 10) {
            // Sabse purani key delete karo (Peheli key)
            delete savedData[keys[0]];
        }
    }
    localStorage.setItem('continueWatching', JSON.stringify(savedData));
});