document.addEventListener("DOMContentLoaded", () => {

  const slides = document.querySelector(".slides");
  const slideItems = document.querySelectorAll(".slides a");
  const prevBtn = document.querySelector(".prev");
  const nextBtn = document.querySelector(".next");
  const dotsContainer = document.querySelector(".dots");

  if (!slides || slideItems.length === 0) return;

  let index = 1;
  let autoSlide;
  const totalSlides = slideItems.length;

  /* ===== CLONE FIRST & LAST ===== */

  const firstClone = slideItems[0].cloneNode(true);
  const lastClone = slideItems[totalSlides - 1].cloneNode(true);

  slides.appendChild(firstClone);
  slides.insertBefore(lastClone, slideItems[0]);

  const allSlides = document.querySelectorAll(".slides a");

  slides.style.transform = `translateX(-100%)`;

  /* ===== CREATE DOTS ===== */

  slideItems.forEach((_, i) => {
    const dot = document.createElement("span");
    if (i === 0) dot.classList.add("active");

    dot.addEventListener("click", () => {
      index = i + 1;
      updateSlide();
      resetAutoSlide();
    });

    dotsContainer.appendChild(dot);
  });

  const dots = document.querySelectorAll(".dots span");

  function updateDots() {
    dots.forEach(dot => dot.classList.remove("active"));
    dots[index - 1]?.classList.add("active");
  }

  function updateSlide() {
    slides.style.transition = "transform 0.6s ease-in-out";
    slides.style.transform = `translateX(-${index * 100}%)`;
    updateDots();
  }

  nextBtn.addEventListener("click", () => {
    if (index >= allSlides.length - 1) return;
    index++;
    updateSlide();
    resetAutoSlide();
  });

  prevBtn.addEventListener("click", () => {
    if (index <= 0) return;
    index--;
    updateSlide();
    resetAutoSlide();
  });

  slides.addEventListener("transitionend", () => {
    if (allSlides[index] === firstClone) {
      slides.style.transition = "none";
      index = 1;
      slides.style.transform = `translateX(-${index * 100}%)`;
    }

    if (allSlides[index] === lastClone) {
      slides.style.transition = "none";
      index = totalSlides;
      slides.style.transform = `translateX(-${index * 100}%)`;
    }
  });

  /* ===== AUTO SLIDE (STABLE VERSION) ===== */
  function startAutoSlide() {
    // Pehle purana koi bhi timer chal raha ho toh usey khatam karo
    stopAutoSlide();

    autoSlide = setInterval(() => {
      index++;
      updateSlide();
    }, 4300);
  }

  function stopAutoSlide() {
    if (autoSlide) {
      clearInterval(autoSlide);
      autoSlide = null;
    }
  }

  function resetAutoSlide() {
    stopAutoSlide();
    startAutoSlide();
  }

  /* ===== TAB SWITCH FIX (THE FINAL FIX) ===== */
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      stopAutoSlide(); // Tab chhoda toh timer bilkul band
      console.log("Slider Stopped");
    } else {
      // Tab par wapas aaye toh 500ms wait karke shuru karo taaki browser settle ho jaye
      setTimeout(() => {
        index = Math.round(index); // Index ko decimal se bachane ke liye
        startAutoSlide();
        updateSlide();
      }, 500);
      console.log("Slider Restarted");
    }
  });
  startAutoSlide();

  /* ===== PERFECT TOUCH SUPPORT ===== */

  let startX = 0;

  slides.addEventListener("touchstart", (e) => {
    startX = e.touches[0].clientX;
    clearInterval(autoSlide);
  }, { passive: true });

  slides.addEventListener("touchend", (e) => {

    let endX = e.changedTouches[0].clientX;
    let diff = startX - endX;

    if (Math.abs(diff) > 50) {

      if (diff > 0) {
        // Swipe Left → Next
        if (index < allSlides.length - 1) {
          index++;
        }
      } else {
        // Swipe Right → Prev
        if (index > 0) {
          index--;
        }
      }

      updateSlide();
    }

    resetAutoSlide();

  }, { passive: true });



});

/* ================= UNIVERSAL ROW SLIDER ================= */

function initRowSlider(sectionClass, containerClass, prevClass, nextClass) {

  const section = document.querySelector(sectionClass);
  const container = document.querySelector(containerClass);
  const prevBtn = document.querySelector(prevClass);
  const nextBtn = document.querySelector(nextClass);

  if (!section || !container || !prevBtn || !nextBtn) return;

  function getScrollAmount() {
    const card = container.querySelector("div");
    if (!card) return 200;
    const gap = 600; // same as CSS gap
    return card.offsetWidth + gap;
  }

  function updateButtons() {
    const maxScroll = container.scrollWidth - container.clientWidth;

    if (container.scrollLeft <= 0) {
      prevBtn.style.opacity = "0";
      prevBtn.style.pointerEvents = "none";
    } else {
      prevBtn.style.opacity = "1";
      prevBtn.style.pointerEvents = "auto";
    }

    if (container.scrollLeft >= maxScroll - 5) {
      nextBtn.style.opacity = "0";
      nextBtn.style.pointerEvents = "none";
    } else {
      nextBtn.style.opacity = "1";
      nextBtn.style.pointerEvents = "auto";
    }
  }

  nextBtn.addEventListener("click", () => {
    container.scrollBy({
      left: getScrollAmount(),
      behavior: "smooth"
    });
  });

  prevBtn.addEventListener("click", () => {
    container.scrollBy({
      left: -getScrollAmount(),
      behavior: "smooth"
    });
  });

  container.addEventListener("scroll", updateButtons);
  window.addEventListener("resize", updateButtons);

  updateButtons();
}


/* ================= CALL FOR ALL SECTIONS ================= */

document.addEventListener("DOMContentLoaded", () => {

  initRowSlider(".latest-section", ".lcard", ".l-prev", ".l-next");
  initRowSlider(".movies-section", ".mcard", ".m-prev", ".m-next");
  initRowSlider(".shows-section", ".scard", ".s-prev", ".s-next");
  initRowSlider(".animes-section", ".acard", ".a-prev", ".a-next");
  initRowSlider(".blockbuster-section", ".bcard", ".b-prev", ".b-next");

});


/* ================= CATEGORIES SCROLL ================= */

function initCategorySlider() {

  const container = document.querySelector(".gcards");
  const prevBtn = document.querySelector(".g-prev");
  const nextBtn = document.querySelector(".g-next");

  if (!container || !prevBtn || !nextBtn) return;

  function getScrollAmount() {
    const card = container.querySelector("div");
    if (!card) return 200;
    const gap = 160; // same as CSS gap
    return card.offsetWidth + gap;
  }

  function updateButtons() {
    const maxScroll = container.scrollWidth - container.clientWidth;

    prevBtn.style.opacity = container.scrollLeft <= 0 ? "0" : "1";
    nextBtn.style.opacity = container.scrollLeft >= maxScroll - 5 ? "0" : "1";
  }

  nextBtn.addEventListener("click", () => {
    container.scrollBy({
      left: getScrollAmount(),
      behavior: "smooth"
    });
  });

  prevBtn.addEventListener("click", () => {
    container.scrollBy({
      left: -getScrollAmount(),
      behavior: "smooth"
    });
  });

  container.addEventListener("scroll", updateButtons);
  window.addEventListener("resize", updateButtons);

  updateButtons();
}

document.addEventListener("DOMContentLoaded", initCategorySlider);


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

document.addEventListener('DOMContentLoaded', () => {
  const introOverlay = document.querySelector('.intro');
  const homeContent = document.querySelector('.home-content');

  // 1. Pehle check karo session memory
  const hasSeenIntro = sessionStorage.getItem('intro-done');

  if (hasSeenIntro) {
    // AGAR DEKH CHUKA HAI: To intro ko turant hata do
    if (introOverlay) introOverlay.style.display = 'none';

    // Home content ko bina animation ke dikhao
    if (homeContent) {
      homeContent.style.opacity = '1';
      homeContent.style.transform = 'scale(1)';
      homeContent.style.animation = 'none';
    }
  } else {
    // AGAR PEHLI BAAR AAYA HAI:
    if (introOverlay) {
      introOverlay.style.display = 'flex'; // Ensure dikhe

      // 3.2 second baad memory mein save karo aur hide karo
      setTimeout(() => {
        sessionStorage.setItem('intro-done', 'true');
        introOverlay.style.opacity = '0';
        setTimeout(() => {
          introOverlay.style.display = 'none';
        }, 500); // Smooth fade out ke liye
      }, 3200);
    }
  }
});

function displayContinueWatching() {
  const continueSection = document.getElementById("continue-section");
  const container = document.getElementById("continue-container");

  // 1. Data uthao (Sirf ek baar declare karo)
  const savedData = JSON.parse(localStorage.getItem('continueWatching')) || {};

  // Object ko array mein convert karo
  let items = Object.values(savedData);

  if (items.length > 0) {
    continueSection.style.display = "block";
    container.innerHTML = "";

    // 🔥 LIMIT LOGIC: Sirf aakhri 10 items rakho aur unhe reverse karo
    // Isse sabse latest wala sabse pehle dikhega
    items.slice(-10).reverse().forEach(item => {

      // Safety check: Agar duration 0 hai toh calculation crash na ho
      const progress = item.duration > 0 ? (item.time / item.duration) * 100 : 0;

      // 2. Link Logic
      let finalLink;
      if (item.type === "movie") {
        finalLink = `player.html?id=${item.id}`;
      } else {
        // episodes.html par bhej rahe hain with resumeE
        finalLink = `episodes.html?id=${item.id}&s=${item.s}&resumeE=${item.e}`;
      }

      // 3. HTML Card banana
      const card = `
                <div class="continue-card">
                    <a href="${finalLink}">
                        <div class="img-box">
                            <img src="${item.image}" alt="${item.title}">
                            <div class="play-mini">▶</div>
                            <div class="progress-bar-bg">
                                <div class="progress-line" style="width: ${progress}%"></div>
                            </div>
                        </div>
                        <h3>${item.title}</h3>
                        ${item.type !== 'movie' ? `<span>S${item.s} E${item.e}</span>` : ''}
                    </a>
                </div>
            `;
      container.innerHTML += card;
    });
  } else {
    // Agar koi data nahi hai toh section chhupa do
    continueSection.style.display = "none";
  }

  // Cards banne ke baad buttons ko refresh karo
  setTimeout(() => {
    initRowSlider("#continue-section", "#continue-container", ".c-l-prev", ".c-l-next");
  }, 100);
}

// Page load hote hi function chalao
document.addEventListener("DOMContentLoaded", displayContinueWatching);

document.addEventListener("DOMContentLoaded", () => {
  // Baaki sliders ke saath ise bhi call karo
  initRowSlider("#continue-section", "#continue-container", ".c-l-prev", ".c-l-next");
});



