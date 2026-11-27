(function () {
  "use strict";

  const book = document.getElementById("book");
  const library = document.querySelector(".ebook-library");
  const summary = library.querySelector("summary");
  const menu = library.querySelector("nav");
  const narrow = window.matchMedia("(max-width: 899px)");
  const storageKey = "mtpc-ebook-guide-v1";
  const launch = document.createElement("button");
  launch.type = "button";
  launch.className = "ebook-guide-launch";
  launch.textContent = "Hướng dẫn sử dụng";
  menu.appendChild(launch);

  document.body.insertAdjacentHTML("beforeend", `
    <div class="ebook-guide" hidden>
      <div class="ebook-guide-ring" aria-hidden="true"></div>
      <span class="ebook-guide-hand" aria-hidden="true">☞</span>
      <section class="ebook-guide-card" role="dialog" aria-labelledby="ebook-guide-title" aria-describedby="ebook-guide-copy">
        <button class="ebook-guide-skip" type="button" aria-label="Bỏ qua hướng dẫn">×</button>
        <div class="ebook-guide-message" aria-live="polite">
          <h2 id="ebook-guide-title"></h2>
          <p id="ebook-guide-copy"></p>
        </div>
        <div class="ebook-guide-controls">
          <span class="ebook-guide-count"></span>
          <button class="ebook-guide-next" type="button">Tiếp</button>
        </div>
      </section>
    </div>
  `);

  const guide = document.querySelector(".ebook-guide");
  const card = guide.querySelector(".ebook-guide-card");
  const ring = guide.querySelector(".ebook-guide-ring");
  const hand = guide.querySelector(".ebook-guide-hand");
  const title = card.querySelector("h2");
  const copy = card.querySelector("#ebook-guide-copy");
  const count = card.querySelector(".ebook-guide-count");
  const next = card.querySelector(".ebook-guide-next");
  const skip = card.querySelector(".ebook-guide-skip");
  const coverButton = book.querySelector(".cover-open");
  const nextPage = document.getElementById("btnNext");
  const steps = [
    { title: "Mở sách", copy: () => "Bấm nút trên bìa để bắt đầu.", target: () => coverButton },
    {
      title: "Lật trang",
      copy: () => narrow.matches
        ? "Vuốt ngang hoặc bấm mũi tên dưới sách."
        : "Bấm mép sách hoặc dùng phím ← và →.",
      target: () => nextPage.disabled ? document.getElementById("btnPrev") : nextPage
    },
    {
      title: "Đổi ebook",
      copy: () => narrow.matches
        ? "Mở Danh sách ebook, rồi chọn cuốn muốn đọc."
        : "Chọn cuốn bạn muốn đọc trong thư viện.",
      target: () => narrow.matches ? summary : menu.querySelector('a:not([aria-current="page"])')
    }
  ];

  let step = 0;
  let launchedByUser = false;

  function place() {
    if (guide.hidden) return;
    const target = steps[step].target().getBoundingClientRect();
    const width = document.documentElement.clientWidth;
    const height = document.documentElement.clientHeight;
    const centerX = target.left + target.width / 2;
    const centerY = target.top + target.height / 2;
    const below = centerY < height / 2;
    const cardSize = card.getBoundingClientRect();
    const limit = (value, min, max) => Math.max(min, Math.min(max, value));
    const ringLeft = Math.max(0, target.left - 4);
    const ringTop = Math.max(0, target.top - 4);

    Object.assign(ring.style, {
      left: ringLeft + "px",
      top: ringTop + "px",
      width: Math.min(width, target.right + 4) - ringLeft + "px",
      height: Math.min(height, target.bottom + 4) - ringTop + "px"
    });
    let cardX = centerX - cardSize.width / 2;
    let cardY = below ? target.bottom + 36 : target.top - cardSize.height - 36;
    let handX = centerX;
    let handY = below ? target.bottom + 17 : target.top - 17;
    let angle = below ? -90 : 90;
    if (!narrow.matches) {
      const left = target.left - cardSize.width - 38;
      const right = target.right + 38;
      if (left >= library.getBoundingClientRect().right + 10) {
        cardX = left;
        cardY = centerY - cardSize.height / 2;
        handX = target.left - 17;
        handY = centerY;
        angle = 0;
      } else if (right + cardSize.width <= width - 12) {
        cardX = right;
        cardY = centerY - cardSize.height / 2;
        handX = target.right + 17;
        handY = centerY;
        angle = 180;
      }
    }
    hand.style.left = limit(handX, 15, width - 15) + "px";
    hand.style.top = limit(handY, 15, height - 15) + "px";
    hand.style.setProperty("--guide-angle", angle + "deg");
    card.style.left = limit(cardX, 12, width - cardSize.width - 12) + "px";
    card.style.top = limit(cardY, 12, height - cardSize.height - 12) + "px";
  }

  function render() {
    title.textContent = steps[step].title;
    copy.textContent = steps[step].copy();
    count.textContent = (step + 1) + " / " + steps.length;
    next.textContent = step === steps.length - 1 ? "Xong" : "Tiếp";
    place();
  }

  function start(manual) {
    launchedByUser = manual;
    step = coverButton.closest(".face").inert ? 1 : 0;
    if (narrow.matches) library.open = false;
    guide.hidden = false;
    document.body.dataset.ebookGuideActive = "";
    render();
    if (manual) next.focus();
    try { localStorage.setItem(storageKey, "1"); } catch {}
  }

  function close(restoreFocus) {
    const returnToLibrary = restoreFocus && (launchedByUser || card.contains(document.activeElement));
    guide.hidden = true;
    delete document.body.dataset.ebookGuideActive;
    if (returnToLibrary) (narrow.matches ? summary : launch).focus();
  }

  function advance() {
    if (step === steps.length - 1) {
      close(true);
      return;
    }
    step++;
    render();
  }

  launch.addEventListener("click", () => start(true));
  next.addEventListener("click", advance);
  skip.addEventListener("click", () => close(true));
  card.addEventListener("keydown", event => event.stopPropagation());
  document.addEventListener("keydown", event => {
    if (!guide.hidden && event.key === "Escape") {
      event.stopPropagation();
      close(true);
    }
  }, true);
  coverButton.addEventListener("click", () => {
    if (!guide.hidden && step === 0) advance();
  });
  summary.addEventListener("click", () => {
    if (!guide.hidden && step === steps.length - 1) close(false);
  });
  library.addEventListener("toggle", place);
  window.addEventListener("resize", render);
  document.addEventListener("fullscreenchange", () => {
    if (!guide.hidden && document.fullscreenElement) close(false);
  });
  new ResizeObserver(place).observe(book);

  let seen = false;
  try { seen = localStorage.getItem(storageKey) === "1"; } catch {}
  if (!seen) requestAnimationFrame(() => { if (guide.hidden) start(false); });
})();
