/* ==========================================================================
   Lutza — portfolio interactions
   ========================================================================== */
(function () {
  "use strict";

  var root = document.documentElement;
  var body = document.body;
  root.dataset.app = 'ready';
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ------------------------------ radial layout ------------------------- */
  var railItems = Array.prototype.slice.call(document.querySelectorAll(".rail__item"));
  var rail = document.getElementById("rail");
  var railToggle = document.getElementById("railToggle");
  var menuToggle = document.getElementById("menuToggle");
  var mobileMenu = document.getElementById("mobileMenu");

  var START_DEG = -78;
  var END_DEG = 78;

  function railRadius() {
    var w = window.innerWidth;
    // mirror the CSS gutter so the open menu always stays clear of the text column
    var gutter = Math.max(300, Math.min(w * 0.27, 440));
    var hub = Math.max(56, Math.min(w * 0.05, 76));
    var fit = gutter - hub - 22;
    return Math.max(152, Math.min(w * 0.165, 258, fit));
  }

  function layoutRail() {
    var radius = railRadius();
    root.style.setProperty("--rail-r", radius + "px");

    var count = railItems.length;
    railItems.forEach(function (item, i) {
      var t = count > 1 ? i / (count - 1) : 0.5;
      var angle = (START_DEG + (END_DEG - START_DEG) * t) * (Math.PI / 180);
      item.style.setProperty("--x", (Math.cos(angle) * radius).toFixed(1) + "px");
      item.style.setProperty("--y", (Math.sin(angle) * radius).toFixed(1) + "px");
    });
  }

  layoutRail();

  function handleResize() {
    layoutRail();
  }

  window.addEventListener("resize", handleResize);

  if ("ResizeObserver" in window) {
    var frameQueued = false;
    new ResizeObserver(function () {
      if (frameQueued) return;
      frameQueued = true;
      requestAnimationFrame(function () {
        frameQueued = false;
        layoutRail();
      });
    }).observe(document.documentElement);
  }
  window.addEventListener("orientationchange", layoutRail);
  window.addEventListener("load", layoutRail);
  setTimeout(layoutRail, 300);

  /* -------------------------------- theme ------------------------------- */
  var themeToggle = document.getElementById("themeToggle");
  var themeMeta = document.querySelector('meta[name="theme-color"]');
  var THEME_KEY = "lutza-theme";

  function activeTheme() {
    return root.dataset.theme === "dark" ? "dark" : "light";
  }

  function applyTheme(theme, persist) {
    root.dataset.theme = theme;

    if (themeToggle) {
      var label = themeToggle.querySelector(".theme-toggle__label");
      themeToggle.setAttribute("aria-pressed", String(theme === "dark"));
      themeToggle.setAttribute(
        "aria-label",
        theme === "dark" ? "Ganti ke mode terang" : "Ganti ke mode gelap"
      );
      if (label) label.textContent = theme === "dark" ? "Terang" : "Gelap";
    }

    if (themeMeta) {
      themeMeta.setAttribute("content", theme === "dark" ? "#12100d" : "#f3f0ea");
    }

    if (persist) {
      try { localStorage.setItem(THEME_KEY, theme); } catch (e) {}
    }
  }

  applyTheme(activeTheme(), false);

  if (themeToggle) {
    themeToggle.addEventListener("click", function () {
      applyTheme(activeTheme() === "dark" ? "light" : "dark", true);
    });
  }

  /* ------------------------------ nav state ----------------------------- */
  function closeRail() {
    body.classList.remove("rail-open");
    if (railToggle) railToggle.setAttribute("aria-expanded", "false");
  }

  function closeMenu() {
    body.classList.remove("menu-open");
    if (menuToggle) menuToggle.setAttribute("aria-expanded", "false");
    if (mobileMenu) mobileMenu.setAttribute("aria-hidden", "true");
  }

  if (railToggle) {
    railToggle.addEventListener("click", function (e) {
      e.stopPropagation();
      var open = body.classList.toggle("rail-open");
      railToggle.setAttribute("aria-expanded", String(open));
      railToggle.setAttribute(
        "aria-label",
        open ? "Close radial menu" : "Open radial menu"
      );
    });
  }

  if (menuToggle) {
    menuToggle.addEventListener("click", function () {
      var open = body.classList.toggle("menu-open");
      menuToggle.setAttribute("aria-expanded", String(open));
      mobileMenu.setAttribute("aria-hidden", String(!open));
    });
  }

  if (mobileMenu) {
    mobileMenu.querySelectorAll("a").forEach(function (a) {
      a.addEventListener("click", closeMenu);
    });
  }

  railItems.forEach(function (item) {
    var link = item.querySelector("a");
    if (link) link.addEventListener("click", closeRail);
  });

  document.addEventListener("click", function (e) {
    if (!body.classList.contains("rail-open")) return;
    if (rail && rail.contains(e.target)) return;
    closeRail();
  });

  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    closeRail();
    closeMenu();
  });

  /* ------------------------------ reveals ------------------------------- */
  var revealEls = Array.prototype.slice.call(document.querySelectorAll("[data-reveal]"));

  if ("IntersectionObserver" in window && !reduceMotion) {
    var revealObserver = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-in");
          revealObserver.unobserve(entry.target);
        });
      },
      { rootMargin: "0px 0px -12% 0px", threshold: 0.08 }
    );
    revealEls.forEach(function (el) {
      var rect = el.getBoundingClientRect();
      if (rect.top < window.innerHeight * 0.95 && rect.bottom > -40) {
        el.classList.add("is-in");
      } else {
        revealObserver.observe(el);
      }
    });
  } else {
    revealEls.forEach(function (el) { el.classList.add("is-in"); });
  }

  /* ------------------------------ counters ------------------------------ */
  var counters = Array.prototype.slice.call(document.querySelectorAll("[data-count]"));

  function runCounter(el) {
    var target = parseInt(el.getAttribute("data-count"), 10) || 0;
    var suffix = el.getAttribute("data-suffix") || "";
    var duration = 1250;
    var start = null;

    if (reduceMotion) {
      el.textContent = String(target).padStart(2, "0") + suffix;
      return;
    }

    function tick(now) {
      if (start === null) start = now;
      var p = Math.min((now - start) / duration, 1);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = String(Math.round(target * eased)).padStart(2, "0") + suffix;
      if (p < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  if (counters.length && "IntersectionObserver" in window) {
    var countObserver = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          runCounter(entry.target);
          countObserver.unobserve(entry.target);
        });
      },
      { threshold: 0.6 }
    );
    counters.forEach(function (el) {
      var rect = el.getBoundingClientRect();
      if (rect.top < window.innerHeight && rect.bottom > 0) {
        runCounter(el);
      } else {
        countObserver.observe(el);
      }
    });
  } else {
    counters.forEach(function (el) {
      el.textContent =
        String(parseInt(el.getAttribute("data-count"), 10) || 0).padStart(2, "0") +
        (el.getAttribute("data-suffix") || "");
    });
  }

  /* --------------------------- active section --------------------------- */
  var sections = Array.prototype.slice.call(
    document.querySelectorAll("main section[id]")
  );
  var navLinks = Array.prototype.slice.call(document.querySelectorAll(".rail__link"));

  function setActive(id) {
    railItems.forEach(function (item) {
      var link = item.querySelector(".rail__link");
      var target = link ? link.getAttribute("href").replace("#", "") : "";
      item.classList.toggle("is-active", target === id);
    });
  }

  if ("IntersectionObserver" in window && sections.length) {
    var sectionObserver = new IntersectionObserver(
      function (entries) {
        var visible = entries
          .filter(function (e) { return e.isIntersecting; })
          .sort(function (a, b) { return b.intersectionRatio - a.intersectionRatio; });
        if (visible.length) setActive(visible[0].target.id);
      },
      { rootMargin: "-42% 0px -48% 0px", threshold: [0, 0.25, 0.6] }
    );
    sections.forEach(function (s) { sectionObserver.observe(s); });
  }

  /* --------------------------- progress + parallax ---------------------- */
  var progressBar = document.getElementById("progressBar");
  var heroFigure = document.querySelector(".hero__figure");
  var ticking = false;

  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      var docH = document.documentElement.scrollHeight - window.innerHeight;
      var p = docH > 0 ? (window.scrollY / docH) * 100 : 0;
      if (progressBar) progressBar.style.width = Math.min(100, Math.max(0, p)) + "%";

      if (heroFigure && !reduceMotion && window.scrollY < window.innerHeight) {
        heroFigure.style.transform =
          "translate3d(0," + (window.scrollY * 0.05).toFixed(1) + "px,0)";
      }
      ticking = false;
    });
  }

  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ------------------------------ cursor -------------------------------- */
  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  if (finePointer && !reduceMotion) {
    var cursor = document.getElementById("cursor");
    var dot = cursor ? cursor.querySelector(".cursor__dot") : null;
    var ring = cursor ? cursor.querySelector(".cursor__ring") : null;

    if (cursor && dot && ring) {
      document.body.classList.add("has-cursor");
      var mx = window.innerWidth / 2;
      var my = window.innerHeight / 2;
      var rx = mx;
      var ry = my;
      var started = false;

      window.addEventListener("mousemove", function (e) {
        mx = e.clientX;
        my = e.clientY;
        if (!started) {
          rx = mx;
          ry = my;
          started = true;
        }
        dot.style.transform = "translate3d(" + mx + "px," + my + "px,0)";
      });

      (function loop() {
        rx += (mx - rx) * 0.16;
        ry += (my - ry) * 0.16;
        ring.style.transform = "translate3d(" + rx.toFixed(2) + "px," + ry.toFixed(2) + "px,0)";
        requestAnimationFrame(loop);
      })();

      var hoverables = "a, button, input, textarea, .project__media, .stat";
      document.addEventListener("mouseover", function (e) {
        if (e.target.closest && e.target.closest(hoverables)) {
          body.classList.add("cursor-active");
        }
      });
      document.addEventListener("mouseout", function (e) {
        if (e.target.closest && e.target.closest(hoverables)) {
          body.classList.remove("cursor-active");
        }
      });
    }
  }

  /* ------------------------------- form --------------------------------- */
  var form = document.getElementById("contactForm");
  var note = document.getElementById("formNote");

  if (form) {
    form.addEventListener("submit", function (e) {
      e.preventDefault();

      var name = form.querySelector("#name");
      var email = form.querySelector("#email");
      var message = form.querySelector("#message");

      if (!form.checkValidity()) {
        if (note) {
          note.textContent = "Mohon lengkapi kolom yang wajib diisi.";
        }
        var firstInvalid = form.querySelector(":invalid");
        if (firstInvalid) firstInvalid.focus();
        return;
      }

      if (note) {
        note.textContent =
          "Terima kasih, " +
          (name.value.trim().split(" ")[0] || "teman") +
          ". Pesan Anda sudah siap — formulir ini hanya demo front-end, jadi hubungkan ke layanan email Anda untuk menerimanya.";
      }
      form.reset();
      void email;
      void message;
    });
  }

  /* -------------------------------- misc -------------------------------- */
  var year = document.getElementById("year");
  if (year) year.textContent = String(new Date().getFullYear());

  window.addEventListener("load", function () {
    body.classList.add("is-loaded");
  });
  // fallback in case the load event already fired
  if (document.readyState === "complete") body.classList.add("is-loaded");
})();
