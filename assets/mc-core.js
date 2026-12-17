/* Motor compartido de las propuestas de Andrea Digitalmente · Masterclass 28-dic.
   Gestiona: configuración editable en un solo sitio, captura y persistencia de UTM,
   cuenta regresiva al 28-dic-2026, reproductor YouTube con poster real de Andrea,
   eventos de Meta Pixel (cuando se configure el ID) y formulario de lista calificada
   con sus dos salidas exactas (pagar ahora / recibir el link de pago). */

(function () {
  "use strict";

  /* ── CONFIGURACIÓN DE PRODUCCIÓN (editar al recibir los datos finales) ── */
  const CONFIG = window.ANDREA_MC_CONFIG || {
    campaign: "masterclass-dic-2026",
    priceUsd: 37,
    eventIso: "2026-12-28T19:00:00+01:00", /* Lunes 28 dic · ajustar hora/zona confirmada */
    youtubeId: "",                         /* Pegar ID de YouTube cuando Andrea grabe el 21-dic */
    testimonialVideoUrl: "",               /* Pegar URL/MP4 del testimonio de Yoli y Carolina */
    paymentUrl: "",                        /* Link de Stripe / PayPal / PerfectFlow */
    webhookUrl: "",                        /* Endpoint del CRM / Activepieces para A01 y A02 */
    metaPixelId: ""                        /* ID de Meta Pixel */
  };

  /* ── 1. CAPTURA Y PERSISTENCIA DE UTM ── */
  const UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "fbclid", "gclid"];

  function readUtms() {
    const params = new URLSearchParams(window.location.search);
    const saved = {};
    try {
      const prev = JSON.parse(sessionStorage.getItem("ad_utms") || "{}");
      Object.assign(saved, prev);
    } catch (_) {}

    UTM_KEYS.forEach(function (k) {
      const val = params.get(k);
      if (val) saved[k] = val;
    });
    if (!saved.utm_campaign) saved.utm_campaign = CONFIG.campaign;
    if (!saved.utm_source && document.referrer) {
      try { saved.referrer = new URL(document.referrer).hostname; } catch (_) {}
    }
    try { sessionStorage.setItem("ad_utms", JSON.stringify(saved)); } catch (_) {}
    return saved;
  }

  const UTMS = readUtms();

  function trackPixel(eventName, data) {
    if (typeof window.fbq === "function") {
      try { window.fbq("track", eventName, data || {}); } catch (_) {}
    }
  }

  /* ── 2. CUENTA REGRESIVA EN VIVO AL 28 DE DICIEMBRE ── */
  function initCountdowns() {
    const boxes = document.querySelectorAll("[data-countdown]");
    if (!boxes.length) return;
    const target = new Date(CONFIG.eventIso).getTime();

    function tick() {
      const diff = Math.max(0, target - Date.now());
      const d = Math.floor(diff / 86400000);
      const h = Math.floor((diff % 86400000) / 3600000);
      const m = Math.floor((diff % 3600000) / 60000);
      const s = Math.floor((diff % 60000) / 1000);
      const pad = function (n) { return String(n).padStart(2, "0"); };

      boxes.forEach(function (box) {
        const set = function (k, v) {
          const el = box.querySelector('[data-cd="' + k + '"]');
          if (el) el.textContent = v;
        };
        set("d", pad(d));
        set("h", pad(h));
        set("m", pad(m));
        set("s", pad(s));
      });
    }
    tick();
    setInterval(tick, 1000);
  }

  /* ── 3. REPRODUCTOR DE VIDEO DE VENTA (INLINE O MODAL CINEMÁTICO, LISTO PARA YOUTUBE 21-DIC) ── */
  function initVideoPlayers() {
    /* Modal cinemático reutilizable para botones [data-video-modal-open] */
    let modal = document.getElementById("ad-video-modal");
    function ensureModal() {
      if (modal) return modal;
      modal = document.createElement("div");
      modal.id = "ad-video-modal";
      modal.setAttribute("role", "dialog");
      modal.setAttribute("aria-modal", "true");
      modal.setAttribute("aria-label", "Video de Andrea Digitalmente");
      modal.hidden = true;
      modal.style.cssText =
        "position:fixed;inset:0;z-index:200;display:grid;place-items:center;padding:20px;" +
        "background:rgba(43,3,11,.88);backdrop-filter:blur(14px);";
      modal.innerHTML =
        '<div style="position:relative;width:min(820px,100%);border-radius:26px;overflow:hidden;' +
        'background:#2B030B;border:2px solid rgba(255,250,211,.35);box-shadow:0 36px 90px rgba(0,0,0,.65)">' +
        '<button type="button" data-modal-close aria-label="Cerrar video" style="position:absolute;top:14px;right:14px;z-index:5;' +
        'width:44px;height:44px;border-radius:50%;border:0;background:rgba(255,251,242,.95);color:#B2001E;' +
        'font-size:20px;font-weight:900;cursor:pointer;display:grid;place-items:center">✕</button>' +
        '<div data-modal-slot style="aspect-ratio:16/9;width:100%;display:grid;place-items:center;position:relative;color:#FFFBF2;text-align:center;padding:28px"></div>' +
        "</div>";
      document.body.appendChild(modal);

      modal.addEventListener("click", function (ev) {
        if (ev.target === modal || ev.target.closest("[data-modal-close]")) closeModal();
      });
      return modal;
    }

    function closeModal() {
      if (!modal || modal.hidden) return;
      const slot = modal.querySelector("[data-modal-slot]");
      if (slot) slot.innerHTML = "";
      modal.hidden = true;
      document.body.style.overflow = "";
    }

    document.querySelectorAll("[data-video-modal-open]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const m = ensureModal();
        const slot = m.querySelector("[data-modal-slot]");
        const ytId = btn.getAttribute("data-youtube-id") || CONFIG.youtubeId;
        trackPixel("ViewContent", { content_name: "Video venta masterclass" });

        if (ytId) {
          slot.innerHTML =
            '<iframe src="https://www.youtube-nocookie.com/embed/' +
            encodeURIComponent(ytId) +
            '?autoplay=1&rel=0&modestbranding=1" title="Video de Andrea Digitalmente" ' +
            'allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" ' +
            'allowfullscreen style="position:absolute;inset:0;width:100%;height:100%;border:0"></iframe>';
        } else {
          const poster = btn.getAttribute("data-poster") || "../assets/fotos/studio-micro.webp";
          slot.innerHTML =
            '<img src="' + poster + '" alt="" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:.32">' +
            '<div style="position:relative;z-index:2;max-width:46ch;display:grid;gap:12px;justify-items:center">' +
            '<span style="padding:6px 14px;border-radius:999px;background:#FD3B93;color:#fff;font-size:11.5px;font-weight:800;letter-spacing:.12em;text-transform:uppercase">Video de venta · 21 de diciembre</span>' +
            '<strong style="font-family:\'DM Serif Display\',Georgia,serif;font-size:clamp(24px,3.2vw,36px);line-height:1.1;color:#FFFAD3">Listo para incrustar el YouTube de Andrea</strong>' +
            '<p style="margin:0;font-size:15px;opacity:.9">Apenas Andrea grabe el video (&lt; 5 min) el 21 de diciembre, pegamos el ID en <code>mc-core.js</code> y se reproduce aquí mismo en HD con autoplay.</p>' +
            '<a href="#registro" data-modal-close style="margin-top:6px;display:inline-flex;align-items:center;min-height:48px;padding:0 24px;border-radius:999px;background:#FFFAD3;color:#2B030B;font-weight:800;font-size:14px;text-decoration:none">Ir directo a reservar mi lugar ($37 USD) →</a>' +
            "</div>";
        }
        m.hidden = false;
        document.body.style.overflow = "hidden";
      });
    });

    document.querySelectorAll("[data-video-trigger]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const wrap = btn.closest("[data-video-stage]");
        if (!wrap) return;
        const ytId = wrap.getAttribute("data-youtube-id") || CONFIG.youtubeId;
        trackPixel("ViewContent", { content_name: "Video venta masterclass" });

        if (ytId) {
          const iframe = document.createElement("iframe");
          iframe.src = "https://www.youtube-nocookie.com/embed/" + encodeURIComponent(ytId) + "?autoplay=1&rel=0&modestbranding=1";
          iframe.title = "Video de Andrea Digitalmente sobre la Masterclass";
          iframe.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture";
          iframe.allowFullscreen = true;
          iframe.className = "mc-iframe";
          wrap.innerHTML = "";
          wrap.appendChild(iframe);
          return;
        }

        const notice = wrap.querySelector("[data-video-notice]");
        if (notice) {
          notice.hidden = false;
          notice.classList.add("is-open");
        }
      });
    });

    document.querySelectorAll("[data-video-close]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const notice = btn.closest("[data-video-notice]");
        if (notice) {
          notice.classList.remove("is-open");
          notice.hidden = true;
        }
      });
    });

    document.addEventListener("keydown", function (ev) {
      if (ev.key !== "Escape") return;
      closeModal();
      document.querySelectorAll("[data-video-notice].is-open").forEach(function (notice) {
        notice.classList.remove("is-open");
        notice.hidden = true;
      });
    });
  }

  /* ── 4. FORMULARIO DE LISTA CALIFICADA CON DOS SALIDAS ── */
  function initForms() {
    document.querySelectorAll("[data-mc-form]").forEach(function (form) {
      let chosenAction = "pagar_ahora";

      /* Detectar zona horaria del visitante por defecto */
      const tzInput = form.querySelector('[name="zona_horaria"]');
      if (tzInput && !tzInput.value) {
        try {
          tzInput.value = Intl.DateTimeFormat().resolvedOptions().timeZone || "Europe/Madrid";
        } catch (_) {
          tzInput.value = "Europe/Madrid";
        }
      }

      /* Capturar qué salida pulsó el usuario */
      form.querySelectorAll("[data-submit-mode]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          chosenAction = btn.getAttribute("data-submit-mode") || "pagar_ahora";
        });
      });

      /* Permitir que selectores interactivos de la página pre-seleccionen el interés */
      window.addEventListener("andrea:select-interest", function (ev) {
        if (!ev.detail || !ev.detail.value) return;
        const radio = form.querySelector('input[name="interes"][value="' + ev.detail.value + '"]');
        if (radio) {
          radio.checked = true;
          radio.dispatchEvent(new Event("change", { bubbles: true }));
        }
        const select = form.querySelector('select[name="interes"]');
        if (select) {
          select.value = ev.detail.value;
          select.dispatchEvent(new Event("change", { bubbles: true }));
        }
      });

      form.addEventListener("submit", function (e) {
        e.preventDefault();
        const statusEl = form.querySelector("[data-form-status]");
        const setMsg = function (text, type) {
          if (!statusEl) return;
          statusEl.textContent = text;
          statusEl.className = "mc-status is-" + type;
          statusEl.hidden = false;
        };

        if (!form.checkValidity()) {
          form.reportValidity();
          setMsg("Revisa los campos marcados para guardar tu lugar.", "error");
          return;
        }

        const fd = new FormData(form);
        const payload = {
          nombre: (fd.get("nombre") || "").toString().trim(),
          correo: (fd.get("correo") || "").toString().trim().toLowerCase(),
          whatsapp_prefijo: (fd.get("whatsapp_prefijo") || "").toString().trim(),
          whatsapp: (fd.get("whatsapp") || "").toString().trim(),
          instagram: (fd.get("instagram") || "").toString().trim(),
          pais: (fd.get("pais") || "").toString().trim(),
          zona_horaria: (fd.get("zona_horaria") || "").toString().trim(),
          ya_gana_dinero: (fd.get("ya_gana_dinero") || "").toString(),
          interes: (fd.get("interes") || "").toString(),
          acepta_comunicaciones: fd.get("consentimiento") === "on",
          consentimiento_fecha: new Date().toISOString(),
          salida_elegida: chosenAction,
          campana: CONFIG.campaign,
          precio_mostrado_usd: CONFIG.priceUsd,
          utms: UTMS
        };

        /* Normalizar @ en Instagram */
        if (payload.instagram && !payload.instagram.startsWith("@")) {
          payload.instagram = "@" + payload.instagram;
        }

        const buttons = form.querySelectorAll('button[type="submit"]');
        buttons.forEach(function (b) { b.disabled = true; });
        setMsg("Guardando tu registro…", "loading");

        const finish = function () {
          buttons.forEach(function (b) { b.disabled = false; });
          if (chosenAction === "pagar_ahora") {
            trackPixel("InitiateCheckout", { value: CONFIG.priceUsd, currency: "USD" });
            if (CONFIG.paymentUrl) {
              const sep = CONFIG.paymentUrl.indexOf("?") >= 0 ? "&" : "?";
              const target = CONFIG.paymentUrl + sep + "prefilled_email=" + encodeURIComponent(payload.correo);
              setMsg("¡Registro guardado! Te estamos llevando al pago seguro…", "ok");
              setTimeout(function () { window.location.href = target; }, 650);
            } else {
              setMsg(
                "¡Listo, " + payload.nombre + "! Tus datos quedaron registrados (origen UTM capturado). En cuanto conectemos la pasarela de cobro de Andrea, este botón te llevará directo al pago de $" + CONFIG.priceUsd + " USD.",
                "ok"
              );
            }
          } else {
            trackPixel("Lead", { content_name: "Lista calificada masterclass" });
            setMsg(
              "¡Anotada, " + payload.nombre + "! Te guardamos en la lista calificada y te enviaremos el link de pago por correo y WhatsApp (" + payload.whatsapp_prefijo + " " + payload.whatsapp + ").",
              "ok"
            );
          }
        };

        if (CONFIG.webhookUrl) {
          fetch(CONFIG.webhookUrl, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
          })
            .then(finish)
            .catch(finish);
        } else {
          /* Modo vista previa / propuesta */
          console.info("[AndreaDigitalmente · Lead capturado]", payload);
          setTimeout(finish, 420);
        }
      });
    });
  }

  /* ── 5. REVELADO AL SCROLL + BARRA DE PROGRESO + CTA FIJO ── */
  function initMotionAndChrome() {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (!reduced && "IntersectionObserver" in window) {
      const targets = document.querySelectorAll("[data-reveal]");
      const obs = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (!entry.isIntersecting) return;
            entry.target.classList.add("is-visible");
            obs.unobserve(entry.target);
          });
        },
        { rootMargin: "0px 0px -8% 0px", threshold: 0.08 }
      );
      targets.forEach(function (el) { obs.observe(el); });
    } else {
      document.querySelectorAll("[data-reveal]").forEach(function (el) {
        el.classList.add("is-visible");
      });
    }

    const bar = document.querySelector("[data-progress]");
    const stickyCta = document.querySelector("[data-sticky-cta]");
    const hero = document.querySelector("[data-hero]");
    let ticking = false;

    function onScroll() {
      ticking = false;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      if (bar && max > 0) {
        bar.style.width = Math.min(100, Math.max(0, (window.scrollY / max) * 100)) + "%";
      }
      if (stickyCta && hero) {
        const rect = hero.getBoundingClientRect();
        const formEl = document.getElementById("registro");
        const inForm = formEl ? formEl.getBoundingClientRect().top < window.innerHeight * 0.65 : false;
        stickyCta.classList.toggle("is-shown", rect.bottom < 120 && !inForm);
      }
    }

    window.addEventListener("scroll", function () {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(onScroll);
      }
    }, { passive: true });
    onScroll();
  }

  document.addEventListener("DOMContentLoaded", function () {
    initCountdowns();
    initVideoPlayers();
    initForms();
    initMotionAndChrome();
  });
})();
