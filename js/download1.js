// 1. URL se Parameters nikalo
const params = new URLSearchParams(window.location.search);
const contentId = params.get("id");
const quality = params.get("q");
const episode = params.get("ep");
const season = params.get("season"); // <-- Season add kiya

// 2. 🔥 NAYA LOGIC: Storage Key mein Episode bhi add kiya
// Isse har episode ka timer alag-alag manage hoga
const storageKey = `timer_done_${contentId}_s${season || '1'}_e${episode || '0'}_q${quality || 'default'}`;
const isAlreadyDone = sessionStorage.getItem(storageKey);

// 3. Variables
let timeLeft = isAlreadyDone ? 0 : 20;
const timerText = document.getElementById('timer-number');
const progressBar = document.getElementById('progress-bar');
const continueBtn = document.getElementById('continue-btn');
const statusText = document.getElementById('status-text');
const totalDash = 314;

// 4. Countdown Logic
const countdown = setInterval(() => {
    if (timeLeft > 0) {
        timeLeft--;
        if (timerText) timerText.innerText = timeLeft;
        if (progressBar) {
            let offset = totalDash - (timeLeft / 20) * totalDash;
            progressBar.style.strokeDashoffset = offset;
        }
    }

    if (timeLeft <= 0) {
        clearInterval(countdown);
        sessionStorage.setItem(storageKey, "true");
        if (timerText) timerText.innerHTML = "✅";
        if (statusText) statusText.innerText = "Link is Ready!";
        if (progressBar) progressBar.style.strokeDashoffset = totalDash;

        if (continueBtn) {
            continueBtn.classList.add('active');
            continueBtn.disabled = false;
            continueBtn.innerText = "Continue to Downloads";
        }
    }
}, 1000);

// 5. Redirect Logic
if (continueBtn) {
    continueBtn.onclick = () => {
        if (contentId) {
            let nextURL = `download2.html?id=${contentId}`;
            if (quality) nextURL += `&q=${quality}`;
            if (episode) nextURL += `&ep=${episode}`;
            if (season) nextURL += `&season=${season}`; // <-- Season aage bheja
            window.location.href = nextURL;
        } else {
            alert("Error: Movie ID Missing!");
            window.location.href = "index.html";
        }
    };
}