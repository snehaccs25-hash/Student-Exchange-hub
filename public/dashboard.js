/* StudentHub dashboard — data is loaded from the Express/MongoDB API. */
(function () {
    "use strict";

    /* ---------- Session ---------- */
    const studentName = sessionStorage.getItem("studentName");
    const studentEmail = sessionStorage.getItem("studentEmail");
    const token = sessionStorage.getItem("studentHubToken");

    if (!studentName || !studentEmail || !token) {
        window.location.replace("login.html");
        return;
    }

    /* ---------- Data ---------- */
    let items = [];
    let resources = [];
    let requests = [];

    async function api(path, options) {
        const response = await fetch(path, Object.assign({ headers: { "Content-Type": "application/json", "Authorization": "Bearer " + token } }, options || {}));
        const data = await response.json().catch(() => ({}));
        if (!response.ok) {
            if (response.status === 401) { sessionStorage.clear(); window.location.replace("login.html"); }
            throw new Error(data.message || "Server request failed.");
        }
        return data;
    }
    async function loadData() {
        const results = await Promise.all([api("/api/items"), api("/api/resources"), api("/api/requests")]);
        items = results[0].items || []; resources = results[1].resources || []; requests = results[2].requests || [];
    }

    /* ---------- Helpers ---------- */
    const $ = function (id) { return document.getElementById(id); };
    const icon = UI.icon;

    function escapeHTML(value) {
        return String(value).replace(/[&<>"']/g, function (character) {
            return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[character];
        });
    }

    /* Only allow web links — blocks javascript: and data: URLs in shared resources. */
    function safeUrl(value) {
        try {
            const url = new URL(value);
            return (url.protocol === "http:" || url.protocol === "https:") ? url.href : "#";
        } catch (e) {
            return "#";
        }
    }

    function initials(fullName) {
        const parts = String(fullName).trim().split(/\s+/).filter(Boolean);
        if (!parts.length) return "S";
        return ((parts[0][0] || "") + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase();
    }

    function slug(value) {
        return String(value).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    }

    function plural(count, singular, pluralWord) {
        return count + " " + (count === 1 ? singular : (pluralWord || singular + "s"));
    }

    /* MongoDB ids identify records; createdAt supplies the display timestamp. */
    function timeAgo(value) {
        const timestamp = typeof value === "object" && value ? Number(value.createdAt) : Number(value);
        if (!Number.isFinite(timestamp) || timestamp < 1e12) return "";
        const seconds = Math.max(0, Math.round((Date.now() - timestamp) / 1000));
        if (seconds < 60) return "Just now";
        const minutes = Math.round(seconds / 60);
        if (minutes < 60) return plural(minutes, "min") + " ago";
        const hours = Math.round(minutes / 60);
        if (hours < 24) return plural(hours, "hour") + " ago";
        const days = Math.round(hours / 24);
        if (days < 30) return plural(days, "day") + " ago";
        return new Date(timestamp).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
    }

    const CATEGORY_ICONS = {
        "Calculator": "calculator", "Stationery": "pencil", "Drawing Kit": "ruler",
        "Books": "book", "Study Table": "table", "Other": "package"
    };
    const TYPE_ICONS = { "Free Donation": "heart-handshake", "Exchange": "repeat", "For Sale": "tag" };
    const RESOURCE_ICONS = { "Notes": "book", "Question Paper": "file-text", "Reference": "library" };

    function categoryIcon(category) { return CATEGORY_ICONS[category] || "package"; }
    function resourceIcon(type) { return RESOURCE_ICONS[type] || "file-text"; }

    function itemTypeBadge(type) {
        return '<span class="badge badge-' + slug(type) + '">' + icon(TYPE_ICONS[type] || "tag", "icon-sm") + escapeHTML(type) + "</span>";
    }
    function conditionBadge(condition) {
        return '<span class="badge badge-outline"><span class="dot c-' + slug(condition) + '"></span>' + escapeHTML(condition) + "</span>";
    }
    function resourceTypeBadge(type) {
        const label = type === "Question Paper" ? "Question Paper" : type;
        return '<span class="badge badge-' + slug(type) + '">' + escapeHTML(label) + "</span>";
    }

    /* Airbnb-style photo header; the tinted icon tile shows if the photo is unavailable. */
    function cardPhoto(key, fallbackIcon, badgeHtml) {
        return '<div class="card-photo">' + icon(fallbackIcon) +
            '<img data-photo src="' + UI.photoUrl(key, 640) + '" alt="" loading="lazy">' + (badgeHtml || "") + "</div>";
    }

    function emptyState(iconName, title, text, actionHref, actionLabel, compact) {
        return '<div class="empty' + (compact ? " empty-compact" : "") + '">' +
            '<div class="empty-icon">' + icon(iconName) + "</div>" +
            "<h3>" + escapeHTML(title) + "</h3>" +
            "<p>" + escapeHTML(text) + "</p>" +
            (actionHref ? '<a class="btn btn-primary btn-sm" href="' + actionHref + '">' + escapeHTML(actionLabel) + "</a>" : "") +
            "</div>";
    }

    function ownerBlock(label, owner) {
        return '<div class="owner"><span class="avatar avatar-sm" aria-hidden="true">' + escapeHTML(initials(owner)) + "</span>" +
            '<span class="owner-text"><small>' + label + '</small><span class="n">' + escapeHTML(owner) + "</span></span></div>";
    }

    function hasRequested(itemId) {
        return requests.some(function (request) { return String(request.itemId) === String(itemId) && request.email === studentEmail; });
    }

    /* ---------- Page routing (URL hash) ---------- */
    const PAGES = {
        home: ["Dashboard", "Your academic sharing community"],
        browse: ["Explore Items", "Discover academic items shared by other students"],
        library: ["Study Library", "Notes, question papers and references from your peers"],
        upload: ["Share an Item", "List an academic item you no longer need"],
        share: ["Upload Study Material", "Share notes, papers or references with the community"],
        listings: ["My Listings", "Items you have shared with the community"],
        requests: ["My Requests", "Items you have requested from other students"]
    };

    function showPage(pageId) {
        if (!PAGES[pageId]) pageId = "home";

        document.querySelectorAll(".page").forEach(function (page) {
            page.classList.toggle("active", page.id === pageId);
        });

        document.querySelectorAll(".nav-link").forEach(function (link) {
            const active = link.dataset.page === pageId;
            link.classList.toggle("active", active);
            if (active) link.setAttribute("aria-current", "page"); else link.removeAttribute("aria-current");
        });

        $("pageTitle").textContent = PAGES[pageId][0];
        $("pageSubtitle").textContent = PAGES[pageId][1];
        document.title = PAGES[pageId][0] + " · StudentHub";

        closeSidebar();
        window.scrollTo(0, 0);
        renderAll();
    }

    function currentPage() {
        return window.location.hash.replace("#", "") || "home";
    }

    function goTo(pageId) {
        if (currentPage() === pageId) { showPage(pageId); } else { window.location.hash = pageId; }
    }

    window.addEventListener("hashchange", function () { showPage(currentPage()); });

    /* ---------- Sidebar (mobile) ---------- */
    const sidebar = $("sidebar");
    const overlay = $("sidebarOverlay");
    const menuBtn = $("menuBtn");

    function openSidebar() {
        sidebar.classList.add("open");
        overlay.classList.add("show");
        menuBtn.setAttribute("aria-expanded", "true");
    }
    function closeSidebar() {
        sidebar.classList.remove("open");
        overlay.classList.remove("show");
        menuBtn.setAttribute("aria-expanded", "false");
    }
    menuBtn.addEventListener("click", function () { sidebar.classList.contains("open") ? closeSidebar() : openSidebar(); });
    overlay.addEventListener("click", closeSidebar);
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeSidebar(); });

    /* ---------- Student profile ---------- */
    $("welcomeName").textContent = studentName;
    $("sidebarName").textContent = studentName;
    $("sidebarEmail").textContent = studentEmail;
    $("topbarName").textContent = studentName;
    $("profileInitial").textContent = initials(studentName);
    $("sidebarAvatar").textContent = initials(studentName);

    /* Connect each form control to its hint / error message for screen readers. */
    document.querySelectorAll(".field").forEach(function (field) {
        const control = field.querySelector(".input, .select, .textarea");
        if (!control || !control.id) return;
        const ids = [control.id + "-hint", control.id + "-error"].filter(function (id) { return $(id); });
        control.setAttribute("aria-describedby", ids.join(" "));
    });

    /* ---------- Forms ---------- */
    $("itemForm").addEventListener("submit", async function (event) {
        event.preventDefault();

        const valid = UI.validateRequired(this, {
            itemName: "Please enter a name for your item.",
            itemCategory: "Please choose a category.",
            itemCondition: "Please select the item's condition.",
            itemType: "Please choose how you want to share it.",
            itemDescription: "Please add a short description."
        });
        if (!valid) return;

        const form = this, submit = $("itemSubmit");
        UI.setLoading(submit, true);
        try {
            const result = await api("/api/items", { method: "POST", body: JSON.stringify({ name: $("itemName").value.trim(), category: $("itemCategory").value, condition: $("itemCondition").value, type: $("itemType").value, description: $("itemDescription").value.trim() }) });
            items.push(result.item); form.reset(); UI.toast("Your item has been uploaded successfully!", "success"); goTo("listings");
        } catch (error) { UI.toast(error.message, "error"); }
        finally { UI.setLoading(submit, false); }
    });

    $("resourceForm").addEventListener("submit", async function (event) {
        event.preventDefault();

        const valid = UI.validateRequired(this, {
            resourceName: "Please enter a resource name.",
            resourceSubject: "Please enter the subject.",
            resourceType: "Please choose a resource type.",
            resourceSemester: "Please choose a semester.",
            resourceLink: "Please paste a link to the material."
        });
        if (!valid) return;

        const link = $("resourceLink");
        if (safeUrl(link.value.trim()) === "#") {
            UI.setError(link, "Please enter a valid link starting with http:// or https://");
            link.focus();
            return;
        }

        const form = this, submit = $("resourceSubmit");
        UI.setLoading(submit, true);
        try {
            const result = await api("/api/resources", { method: "POST", body: JSON.stringify({ title: $("resourceName").value.trim(), subject: $("resourceSubject").value.trim(), type: $("resourceType").value, semester: $("resourceSemester").value, link: link.value.trim() }) });
            resources.push(result.resource); form.reset(); UI.toast("Study material shared successfully!", "success"); goTo("library");
        } catch (error) { UI.toast(error.message, "error"); }
        finally { UI.setLoading(submit, false); }
    });

    /* ---------- Requests ---------- */
    async function requestItem(id) {
        const item = items.find(function (entry) { return String(entry.id) === String(id); });
        if (!item) {
            UI.toast("This item is no longer available.", "error");
            renderAll();
            return;
        }

        if (hasRequested(id)) {
            UI.toast("You have already requested this item.", "warning");
            return;
        }

        try {
            const result = await api("/api/requests", { method: "POST", body: JSON.stringify({ itemId: id }) });
            requests.push(result.request); UI.toast("Item request submitted successfully!", "success"); renderAll();
        } catch (error) { UI.toast(error.message, "error"); }
    }

    /* ---------- Filters ---------- */
    const filters = { category: "All", resourceType: "All" };
    const sortBy = { items: "newest", resources: "newest" };

    function sortedNewestFirst(list) {
        return list.slice().sort(function (a, b) { return Number(b.createdAt || 0) - Number(a.createdAt || 0); });
    }
    function addSortControl(toolbar, kind, label) {
        const wrap = document.createElement("label");
        wrap.className = "sort-control";
        wrap.innerHTML = '<span>' + label + '</span><select class="select sort-select" aria-label="Sort ' + label.toLowerCase() + '"><option value="newest">Newest first</option><option value="oldest">Oldest first</option><option value="az">Name: A to Z</option></select>';
        const select = wrap.querySelector("select");
        select.value = sortBy[kind];
        select.addEventListener("change", function () { sortBy[kind] = select.value; kind === "items" ? renderItems() : renderResources(); });
        toolbar.appendChild(wrap);
    }
    function sortList(list, kind, nameField) {
        return list.slice().sort(function (a, b) {
            if (sortBy[kind] === "az") return String(a[nameField] || "").localeCompare(String(b[nameField] || ""));
            const diff = Number(a.createdAt || 0) - Number(b.createdAt || 0);
            return sortBy[kind] === "oldest" ? diff : -diff;
        });
    }

    function wireChips(containerId, key, render) {
        $(containerId).addEventListener("click", function (event) {
            const chip = event.target.closest(".chip");
            if (!chip) return;
            filters[key] = chip.dataset.value;
            this.querySelectorAll(".chip").forEach(function (other) {
                other.setAttribute("aria-pressed", other === chip ? "true" : "false");
            });
            render();
        });
    }

    /* ---------- Renderers ---------- */
    function itemCard(item) {
        const requested = hasRequested(item.id);
        return '<article class="item-card">' +
            cardPhoto(item.category, categoryIcon(item.category), itemTypeBadge(item.type)) +
            '<div class="card-top"><h3 class="card-title">' + escapeHTML(item.name) + '</h3><p class="card-sub">' + escapeHTML(item.category) + "</p></div>" +
            '<div class="card-badges">' + conditionBadge(item.condition) + "</div>" +
            '<p class="card-desc">' + escapeHTML(item.description) + "</p>" +
            '<div class="card-foot">' + ownerBlock("Listed by", item.owner) +
            (requested
                ? '<button type="button" class="btn btn-sm btn-done" disabled>' + icon("check", "icon-sm") + "Requested</button>"
                : '<button type="button" class="btn btn-sm btn-primary" data-request="' + item.id + '">Request Item</button>') +
            "</div></article>";
    }

    function renderItems() {
        const search = $("itemSearch").value.trim().toLowerCase();
        const category = filters.category;

        const filtered = items.filter(function (item) {
            return item.email !== studentEmail &&
                (item.name.toLowerCase().includes(search) ||
                 item.description.toLowerCase().includes(search)) &&
                (category === "All" || item.category === category);
        });

        const filtering = search !== "" || category !== "All";
        $("itemCount").textContent = filtered.length ? "Showing " + plural(filtered.length, "item") : "";

        $("itemsContainer").innerHTML = filtered.length
            ? sortList(filtered, "items", "name").map(itemCard).join("")
            : (filtering
                ? emptyState("search", "No matching items", "Try a different search term or choose another category.")
                : emptyState("compass", "No items available right now", "When other students share items, they will appear here. Be the first to share something!", "#upload", "Share an item"));
    }

    function resourceCard(resource) {
        return '<article class="item-card">' +
            cardPhoto(resource.type, resourceIcon(resource.type), resourceTypeBadge(resource.type)) +
            '<div class="card-top"><h3 class="card-title">' + escapeHTML(resource.title) + '</h3><p class="card-sub">' + escapeHTML(resource.subject) + "</p></div>" +
            '<dl class="card-meta">' +
            "<div><dt>Subject</dt><dd>" + escapeHTML(resource.subject) + "</dd></div>" +
            "<div><dt>Semester</dt><dd>" + escapeHTML(resource.semester) + "</dd></div></dl>" +
            '<div class="card-foot">' + ownerBlock("Uploaded by", resource.owner) +
            '<a class="btn btn-sm btn-soft" href="' + escapeHTML(safeUrl(resource.link)) + '" target="_blank" rel="noopener noreferrer">Open Study Material' + icon("external-link", "icon-sm") + "</a>" +
            "</div></article>";
    }

    function renderResources() {
        const search = $("resourceSearch").value.trim().toLowerCase();
        const type = filters.resourceType;

        const filtered = resources.filter(function (resource) {
            return (resource.title.toLowerCase().includes(search) ||
                    resource.subject.toLowerCase().includes(search)) &&
                (type === "All" || resource.type === type);
        });

        const filtering = search !== "" || type !== "All";
        $("resourceCount").textContent = filtered.length ? "Showing " + plural(filtered.length, "resource") : "";

        $("resourcesContainer").innerHTML = filtered.length
            ? sortList(filtered, "resources", "title").map(resourceCard).join("")
            : (filtering
                ? emptyState("search", "No matching study materials", "Try a different subject or resource type.")
                : emptyState("library", "No study materials yet", "Notes, question papers and references shared by students will appear here.", "#share", "Upload study material"));
    }

    function renderMyListings() {
        const mine = items.filter(function (item) { return item.email === studentEmail; });

        $("myListings").innerHTML = mine.length
            ? mine.slice().reverse().map(function (item) {
                return '<article class="item-card">' +
                    cardPhoto(item.category, categoryIcon(item.category), itemTypeBadge(item.type)) +
                    '<div class="card-top"><h3 class="card-title">' + escapeHTML(item.name) + '</h3><p class="card-sub">' + timeAgo(item) + "</p></div>" +
                    '<div class="card-badges">' + conditionBadge(item.condition) + "</div>" +
                    '<p class="card-desc">' + escapeHTML(item.description) + "</p>" +
                    '<dl class="card-meta"><div><dt>Category</dt><dd>' + escapeHTML(item.category) + "</dd></div>" +
                    "<div><dt>Condition</dt><dd>" + escapeHTML(item.condition) + "</dd></div>" +
                    "<div><dt>Item type</dt><dd>" + escapeHTML(item.type) + "</dd></div></dl>" +
                    "</article>";
            }).join("")
            : emptyState("package", "You haven't shared any items yet", "Have a calculator, drawing kit or books you no longer need? List them for another student.", "#upload", "Share an item");
    }

    function renderMyRequests() {
        const mine = requests.filter(function (request) { return request.email === studentEmail; });

        $("myRequests").innerHTML = mine.length
            ? mine.slice().reverse().map(function (request) {
                const item = items.find(function (entry) { return String(entry.id) === String(request.itemId); });
                return '<article class="item-card">' +
                    cardPhoto(item ? item.category : "Other", item ? categoryIcon(item.category) : "package", '<span class="badge badge-warning">' + icon("clock", "icon-sm") + "Pending</span>") +
                    '<div class="card-top"><h3 class="card-title">' + escapeHTML(request.itemName) + '</h3><p class="card-sub">' + (item ? escapeHTML(item.category) : "Item") + "</p></div>" +
                    '<dl class="card-meta"><div><dt>Requested from</dt><dd>' + escapeHTML(request.owner) + "</dd></div>" +
                    (item && item.email ? "<div><dt>Owner email</dt><dd>" + escapeHTML(item.email) + "</dd></div>" : "") +
                    "<div><dt>Status</dt><dd>Request submitted</dd></div></dl>" +
                    "</article>";
            }).join("")
            : emptyState("send", "You haven't requested any items yet", "Browse items shared by other students and request the ones you need.", "#browse", "Explore items");
    }

    function renderDashboard() {
        const available = items.filter(function (item) { return item.email !== studentEmail; });
        const mine = items.filter(function (item) { return item.email === studentEmail; });
        const myRequests = requests.filter(function (request) { return request.email === studentEmail; });

        $("totalItems").textContent = available.length;
        $("totalResources").textContent = resources.length;
        $("totalListings").textContent = mine.length;
        $("totalRequests").textContent = myRequests.length;

        /* Recently shared items (by other students, same as Explore) */
        const recentItems = sortedNewestFirst(available).slice(0, 4);
        $("recentItems").innerHTML = recentItems.length
            ? recentItems.map(function (item) {
                return '<a class="list-row" href="#browse"><span class="list-icon">' + icon(categoryIcon(item.category)) + "</span>" +
                    '<span class="list-body"><span class="list-title">' + escapeHTML(item.name) + "</span>" +
                    '<span class="list-meta">' + escapeHTML(item.category) + " · by " + escapeHTML(item.owner) + (timeAgo(item) ? " · " + timeAgo(item) : "") + "</span></span>" +
                    itemTypeBadge(item.type) + "</a>";
            }).join("")
            : emptyState("compass", "Nothing shared yet", "Items shared by other students will show up here.", "", "", true);

        /* Recently uploaded study materials */
        const recentResources = sortedNewestFirst(resources).slice(0, 4);
        $("recentResources").innerHTML = recentResources.length
            ? recentResources.map(function (resource) {
                return '<a class="list-row" href="#library"><span class="list-icon violet">' + icon(resourceIcon(resource.type)) + "</span>" +
                    '<span class="list-body"><span class="list-title">' + escapeHTML(resource.title) + "</span>" +
                    '<span class="list-meta">' + escapeHTML(resource.subject) + " · " + escapeHTML(resource.semester) + " · by " + escapeHTML(resource.owner) + "</span></span>" +
                    resourceTypeBadge(resource.type) + "</a>";
            }).join("")
            : emptyState("library", "No study materials yet", "Uploaded notes and question papers will show up here.", "", "", true);

        /* Student activity — built only from the student's own saved data */
        const activity = [];
        mine.forEach(function (item) {
            activity.push({ time: item.createdAt, tone: "green", icon: "gift", html: "You shared <strong>" + escapeHTML(item.name) + "</strong>" });
        });
        resources.filter(function (resource) { return resource.email === studentEmail; }).forEach(function (resource) {
            activity.push({ time: resource.createdAt, tone: "violet", icon: "cloud-upload", html: "You uploaded <strong>" + escapeHTML(resource.title) + "</strong>" });
        });
        myRequests.forEach(function (request) {
            activity.push({ time: request.createdAt, tone: "", icon: "send", html: "You requested <strong>" + escapeHTML(request.itemName) + "</strong>", noTime: true });
        });
        activity.sort(function (a, b) { return b.time - a.time; });

        $("activityFeed").innerHTML = activity.length
            ? activity.slice(0, 6).map(function (entry) {
                return '<li><span class="tl-dot ' + entry.tone + '">' + icon(entry.icon) + "</span>" +
                    '<div class="tl-body"><p class="tl-text">' + entry.html + "</p>" +
                    (entry.noTime ? "" : '<p class="tl-time">' + timeAgo(entry.time) + "</p>") + "</div></li>";
            }).join("")
            : '<li style="display:block">' + emptyState("clock", "No activity yet", "Share an item, upload study material or request an item and it will appear here.", "", "", true) + "</li>";
    }

    function renderAll() {
        renderDashboard();
        renderItems();
        renderResources();
        renderMyListings();
        renderMyRequests();
    }

    /* ---------- Polished utility controls ---------- */
    addSortControl($("itemSearch").closest(".toolbar"), "items", "Sort items");
    addSortControl($("resourceSearch").closest(".toolbar"), "resources", "Sort resources");

    const topbarActions = document.createElement("div");
    topbarActions.className = "topbar-actions";
    topbarActions.innerHTML = '<span class="today-label" id="todayLabel"></span><button class="icon-btn" type="button" id="refreshBtn" aria-label="Refresh dashboard" title="Refresh data">' + icon("refresh-cw") + '</button><button class="icon-btn" type="button" id="themeBtn" aria-label="Switch colour theme" title="Switch colour theme">' + icon("moon") + '</button>';
    document.querySelector(".topbar").insertBefore(topbarActions, $("topbarName").parentElement);
    $("todayLabel").textContent = new Date().toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" });

    if (localStorage.getItem("studentHubTheme") === "dark") document.body.classList.add("theme-dark");
    function updateThemeButton() {
        const dark = document.body.classList.contains("theme-dark");
        $("themeBtn").innerHTML = icon(dark ? "sun" : "moon");
        $("themeBtn").setAttribute("aria-label", dark ? "Switch to light theme" : "Switch to dark theme");
        $("themeBtn").title = dark ? "Switch to light theme" : "Switch to dark theme";
    }
    updateThemeButton();
    $("themeBtn").addEventListener("click", function () {
        document.body.classList.toggle("theme-dark");
        localStorage.setItem("studentHubTheme", document.body.classList.contains("theme-dark") ? "dark" : "light");
        updateThemeButton();
    });
    $("refreshBtn").addEventListener("click", async function () {
        const button = this; button.classList.add("is-spinning"); button.disabled = true;
        try { await loadData(); renderAll(); UI.toast("StudentHub is up to date.", "success", 2200); }
        catch (error) { UI.toast(error.message || "Could not refresh data.", "error"); }
        finally { button.classList.remove("is-spinning"); button.disabled = false; }
    });

    [["itemName", 120], ["itemDescription", 1500], ["resourceName", 150], ["resourceSubject", 100]].forEach(function (entry) {
        const field = $(entry[0]); if (!field) return;
        field.maxLength = entry[1];
        const counter = document.createElement("span"); counter.className = "char-counter"; counter.setAttribute("aria-live", "polite");
        field.parentElement.appendChild(counter);
        function updateCounter() { counter.textContent = field.value.length + " / " + entry[1]; counter.classList.toggle("near-limit", field.value.length > entry[1] * .88); }
        field.addEventListener("input", updateCounter); updateCounter();
    });

    /* ---------- Events ---------- */
    $("itemSearch").addEventListener("input", renderItems);
    $("resourceSearch").addEventListener("input", renderResources);
    wireChips("itemFilter", "category", renderItems);
    wireChips("resourceFilter", "resourceType", renderResources);

    document.addEventListener("click", function (event) {
        const button = event.target.closest("[data-request]");
        if (button) requestItem(button.dataset.request);
    });

    function logout() {
        sessionStorage.clear();
        window.location.replace("login.html");
    }
    $("logoutBtn").addEventListener("click", logout);
    
/* ---------- StudentHub AI Chatbot - Streaming ---------- */

     const aiPanel = $("aiPanel");
    const aiLauncher = $("aiLauncher");
    const aiClose = $("aiClose");
    const aiForm = $("aiForm");
    const aiInput = $("aiInput");
    const aiMessages = $("aiMessages");
    const aiSend = $("aiSend");

    function addAIMessage(message, sender) {
        const bubble = document.createElement("div");

        bubble.className =
            "ai-message " + (sender === "user" ? "ai-user" : "ai-bot");

        bubble.textContent = message;

        aiMessages.appendChild(bubble);
        aiMessages.scrollTop = aiMessages.scrollHeight;

        return bubble;
    }

    function openAIChat() {
        aiPanel.hidden = false;
        aiLauncher.setAttribute("aria-expanded", "true");
        aiInput.focus();
    }

    function closeAIChat() {
        aiPanel.hidden = true;
        aiLauncher.setAttribute("aria-expanded", "false");
    }

    aiLauncher.addEventListener("click", function () {
        if (aiPanel.hidden) {
            openAIChat();
        } else {
            closeAIChat();
        }
    });

    aiClose.addEventListener("click", closeAIChat);

    aiForm.addEventListener("submit", async function (event) {
        event.preventDefault();

        const question = aiInput.value.trim();

        if (!question) return;

        if (question.length > 1500) {
            UI.toast(
                "Please keep your question under 1500 characters.",
                "warning"
            );
            return;
        }

        addAIMessage(question, "user");

        aiInput.value = "";
        aiInput.style.height = "auto";
        aiSend.disabled = true;

        const typing = addAIMessage(
            "StudentHub AI is thinking...",
            "bot"
        );

        typing.classList.add("ai-typing");

        try {
            const response = await fetch("/api/ai/chat", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": "Bearer " + token
                },
                body: JSON.stringify({
                    question: question
                })
            });

            if (!response.ok) {
                const data = await response.json().catch(() => ({}));

                if (response.status === 401) {
                    sessionStorage.clear();
                    window.location.replace("login.html");
                    return;
                }

                throw new Error(
                    data.message || "AI request failed."
                );
            }

            if (!response.body) {
                throw new Error("Streaming is not supported by this response.");
            }

            typing.remove();

            const answerBubble = addAIMessage("", "bot");

            const reader = response.body.getReader();
            const decoder = new TextDecoder();

            let receivedText = "";

            while (true) {
                const result = await reader.read();

                if (result.done) break;

                receivedText += decoder.decode(
                    result.value,
                    { stream: true }
                );

                answerBubble.textContent = receivedText;

                aiMessages.scrollTop = aiMessages.scrollHeight;
            }

            receivedText += decoder.decode();

            answerBubble.textContent = receivedText ||
                "I couldn't generate an answer. Please try again.";

        } catch (error) {
            typing.remove();

            addAIMessage(
                error.message || "Something went wrong. Please try again.",
                "bot"
            );

        } finally {
            aiSend.disabled = false;
            aiInput.focus();
        }
    });

    // Enter sends; Shift + Enter creates a new line.
    aiInput.addEventListener("keydown", function (event) {
        if (event.key === "Enter" && !event.shiftKey) {
            event.preventDefault();

            if (aiInput.value.trim() && !aiSend.disabled) {
                aiForm.requestSubmit();
            }
        }
    });

    // Automatically expand input.
    aiInput.addEventListener("input", function () {
        aiInput.style.height = "auto";

        aiInput.style.height =
            Math.min(aiInput.scrollHeight, 100) + "px";
    });

    /* ---------- Init ---------- */
    UI.hydrateIcons();
    loadData().then(function () { showPage(currentPage()); }).catch(function (error) { UI.toast(error.message || "Could not load StudentHub data.", "error"); });
})();
