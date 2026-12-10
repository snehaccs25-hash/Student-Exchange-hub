/* StudentHub — shared UI helpers: inline icons, toasts, form validation,
   password toggle. Loaded before every page script. No dependencies. */
(function () {
    "use strict";

    /* Icon set (Lucide-style, 24x24 stroke icons) — inlined so the app works offline. */
    const ICONS = {
        "layout-dashboard": '<rect width="7" height="9" x="3" y="3" rx="1"/><rect width="7" height="5" x="14" y="3" rx="1"/><rect width="7" height="9" x="14" y="12" rx="1"/><rect width="7" height="5" x="3" y="16" rx="1"/>',
        "compass": '<circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/>',
        "library": '<path d="m16 6 4 14"/><path d="M12 6v14"/><path d="M8 8v12"/><path d="M4 4v16"/>',
        "gift": '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13"/><path d="M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7"/><path d="M7.5 8a2.5 2.5 0 0 1 0-5A4.8 8 0 0 1 12 8a4.8 8 0 0 1 4.5-5 2.5 2.5 0 0 1 0 5"/>',
        "cloud-upload": '<path d="M12 13v8"/><path d="M4 14.9A7 7 0 1 1 15.7 8h1.8a4.5 4.5 0 0 1 2.5 8.2"/><path d="m8 17 4-4 4 4"/>',
        "package": '<path d="m7.5 4.27 9 5.15"/><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/>',
        "send": '<path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/>',
        "log-out": '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" x2="9" y1="12" y2="12"/>',
        "search": '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
        "menu": '<line x1="4" x2="20" y1="12" y2="12"/><line x1="4" x2="20" y1="6" y2="6"/><line x1="4" x2="20" y1="18" y2="18"/>',
        "x": '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
        "plus": '<path d="M5 12h14"/><path d="M12 5v14"/>',
        "check": '<path d="M20 6 9 17l-5-5"/>',
        "check-circle": '<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><path d="m9 11 3 3L22 4"/>',
        "alert-circle": '<circle cx="12" cy="12" r="10"/><line x1="12" x2="12" y1="8" y2="12"/><line x1="12" x2="12.01" y1="16" y2="16"/>',
        "info": '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',
        "eye": '<path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',
        "eye-off": '<path d="M9.88 9.88a3 3 0 1 0 4.24 4.24"/><path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68"/><path d="M6.61 6.61A13.53 13.53 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61"/><line x1="2" x2="22" y1="2" y2="22"/>',
        "mail": '<rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>',
        "lock": '<rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
        "user": '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
        "external-link": '<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
        "file-text": '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M10 9H8"/><path d="M16 13H8"/><path d="M16 17H8"/>',
        "graduation-cap": '<path d="M21.42 10.92a1 1 0 0 0-.02-1.84L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.83l8.57 3.91a2 2 0 0 0 1.66 0z"/><path d="M22 10v6"/><path d="M6 12.5V16a6 3 0 0 0 12 0v-3.5"/>',
        "clock": '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
        "arrow-right": '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
        "book": '<path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H19a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H6.5a1 1 0 0 1 0-5H20"/>',
        "calculator": '<rect width="16" height="20" x="4" y="2" rx="2"/><line x1="8" x2="16" y1="6" y2="6"/><line x1="16" x2="16" y1="14" y2="18"/><path d="M16 10h.01M12 10h.01M8 10h.01M12 14h.01M8 14h.01M12 18h.01M8 18h.01"/>',
        "pencil": '<path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/><path d="m15 5 4 4"/>',
        "ruler": '<path d="M21.3 15.3a2.4 2.4 0 0 1 0 3.4l-2.6 2.6a2.4 2.4 0 0 1-3.4 0L2.7 8.7a2.41 2.41 0 0 1 0-3.4l2.6-2.6a2.41 2.41 0 0 1 3.4 0Z"/><path d="m14.5 12.5 2-2"/><path d="m11.5 9.5 2-2"/><path d="m8.5 6.5 2-2"/><path d="m17.5 15.5 2-2"/>',
        "table": '<path d="M12 3v18"/><rect width="18" height="18" x="3" y="3" rx="2"/><path d="M3 9h18"/><path d="M3 15h18"/>',
        "inbox": '<polyline points="22 12 16 12 14 15 10 15 8 12 2 12"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/>',
        "heart-handshake": '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>',
        "repeat": '<path d="m17 2 4 4-4 4"/><path d="M3 11v-1a4 4 0 0 1 4-4h14"/><path d="m7 22-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/>',
        "tag": '<path d="M12.59 2.59A2 2 0 0 0 11.17 2H4a2 2 0 0 0-2 2v7.17a2 2 0 0 0 .59 1.42l8.7 8.7a2.43 2.43 0 0 0 3.42 0l6.58-6.58a2.43 2.43 0 0 0 0-3.42z"/><circle cx="7.5" cy="7.5" r=".5" fill="currentColor"/>',
        "sparkles": '<path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z"/>',
        "shield-check": '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/>',
        "refresh-cw": '<path d="M20 7v5h-5"/><path d="M4 17v-5h5"/><path d="M5.6 9a7 7 0 0 1 11.55-2.6L20 12M4 12l2.85 5.6A7 7 0 0 0 18.4 15"/>',
        "moon": '<path d="M20.9 13A9 9 0 0 1 11 3.1 9 9 0 1 0 20.9 13Z"/>',
        "sun": '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42"/>' ,
        "users": '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>'
    };

    function icon(name, extraClass) {
        const body = ICONS[name] || ICONS["info"];
        return '<svg class="icon' + (extraClass ? " " + extraClass : "") + '" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + body + "</svg>";
    }

    /* Replace <i data-icon="name"> placeholders with inline SVG. */
    function hydrateIcons(root) {
        (root || document).querySelectorAll("i[data-icon]").forEach(function (el) {
            const wrap = document.createElement("span");
            wrap.innerHTML = icon(el.dataset.icon, el.dataset.size ? "icon-" + el.dataset.size : "");
            const svg = wrap.firstChild;
            if (el.className) { el.className.split(/\s+/).forEach(function (c) { if (c) svg.classList.add(c); }); }
            el.replaceWith(svg);
        });
    }

    /* Photography — Unsplash photo ids, one place to swap. Falls back to a tinted icon tile if a photo can't load. */
    const PHOTOS = {
        authStudents: "photo-1522202176988-66273c2fd55f",
        authCampus: "photo-1523240795612-9a054b0db644",
        hero: "photo-1541339907198-e08756dedf3f",
        "Calculator": "photo-1488190211105-8b0e65b80b4e",
        "Stationery": "photo-1434030216411-0b793f4b4173",
        "Drawing Kit": "photo-1503387762-592deb58ef4e",
        "Books": "photo-1495446815901-a7297e633e8d",
        "Study Table": "photo-1456513080510-7bf3a84b82f8",
        "Other": "photo-1481627834876-b7833e8f5570",
        "Notes": "photo-1517842645767-c639042777db",
        "Question Paper": "photo-1513258496099-48168024aec0",
        "Reference": "photo-1507842217343-583bb7270b66"
    };
    function photoUrl(key, width) {
        return "https://images.unsplash.com/" + (PHOTOS[key] || PHOTOS.Other) + "?auto=format&fit=crop&w=" + (width || 640) + "&q=70";
    }
    /* A photo that fails to load is removed, revealing the tinted fallback beneath it. */
    document.addEventListener("error", function (e) {
        if (e.target.tagName === "IMG" && e.target.dataset.photo !== undefined) e.target.remove();
    }, true);
    /* Auth / hero photos declared as <img data-photo="key" data-w="1200"> get their src here. */
    function hydratePhotos() {
        document.querySelectorAll("img[data-photo]").forEach(function (img) {
            if (!img.getAttribute("src")) img.src = photoUrl(img.dataset.photo, Number(img.dataset.w) || 900);
        });
    }

    /* Toast notifications ------------------------------------------------- */
    let region = null;
    function toast(message, type, duration) {
        type = type || "success";
        if (!region) {
            region = document.createElement("div");
            region.className = "toast-region";
            region.setAttribute("aria-live", "polite");
            region.setAttribute("aria-atomic", "false");
            document.body.appendChild(region);
        }
        const iconName = type === "error" ? "alert-circle" : type === "warning" ? "alert-circle" : type === "info" ? "info" : "check-circle";
        const el = document.createElement("div");
        el.className = "toast " + type;
        el.setAttribute("role", type === "error" ? "alert" : "status");

        const msg = document.createElement("div");
        msg.className = "toast-msg";
        msg.textContent = message;

        const close = document.createElement("button");
        close.type = "button";
        close.className = "toast-close";
        close.setAttribute("aria-label", "Dismiss notification");
        close.innerHTML = icon("x", "icon-sm");

        el.insertAdjacentHTML("afterbegin", icon(iconName));
        el.appendChild(msg);
        el.appendChild(close);
        region.appendChild(el);
        while (region.children.length > 4) { region.firstChild.remove(); }

        let timer = null;
        function dismiss() {
            clearTimeout(timer);
            if (!el.isConnected) return;
            el.classList.add("leaving");
            setTimeout(function () { el.remove(); }, 180);
        }
        close.addEventListener("click", dismiss);
        timer = setTimeout(dismiss, duration || 3600);
    }

    /* Form validation helpers ---------------------------------------------- */
    function fieldOf(control) { return control.closest(".field"); }

    function setError(control, message) {
        const field = fieldOf(control);
        if (!field) return;
        field.classList.add("has-error");
        control.setAttribute("aria-invalid", "true");
        const err = field.querySelector(".field-error");
        if (err) { err.querySelector(".msg").textContent = message; }
    }

    function clearError(control) {
        const field = fieldOf(control);
        if (!field) return;
        field.classList.remove("has-error");
        control.removeAttribute("aria-invalid");
    }

    /* Validate required controls; returns true when the form is valid. */
    function validateRequired(form, messages) {
        let first = null;
        form.querySelectorAll("[required]").forEach(function (control) {
            const empty = control.value.trim() === "";
            if (empty) {
                setError(control, (messages && messages[control.id]) || "This field is required.");
                if (!first) first = control;
            } else {
                clearError(control);
            }
        });
        if (first) first.focus();
        return !first;
    }

    function setLoading(button, loading) {
        button.classList.toggle("is-loading", loading);
        button.disabled = loading;
        button.setAttribute("aria-busy", loading ? "true" : "false");
    }

    /* Clear a field's error as soon as the user edits it. */
    document.addEventListener("input", function (e) { if (e.target.matches && e.target.matches(".input, .select, .textarea")) clearError(e.target); });
    document.addEventListener("change", function (e) { if (e.target.matches && e.target.matches(".select")) clearError(e.target); });

    /* Password show / hide */
    document.addEventListener("click", function (e) {
        const btn = e.target.closest && e.target.closest("[data-toggle-password]");
        if (!btn) return;
        const input = document.getElementById(btn.dataset.togglePassword);
        const show = input.type === "password";
        input.type = show ? "text" : "password";
        btn.setAttribute("aria-label", show ? "Hide password" : "Show password");
        btn.setAttribute("aria-pressed", show ? "true" : "false");
        btn.innerHTML = icon(show ? "eye-off" : "eye");
    });

    document.addEventListener("DOMContentLoaded", function () { hydrateIcons(); hydratePhotos(); });

    window.UI = { photoUrl: photoUrl, icon: icon, hydrateIcons: hydrateIcons, toast: toast, setError: setError, clearError: clearError, validateRequired: validateRequired, setLoading: setLoading };
})();
