const timelineEntries = [
    ...window.timelineEntries2024,
    ...window.timelineEntries2025,
    ...window.timelineEntries2026,
    ...window.timelineEntries2027
];
const topFiveLists2026 = window.topFiveLists2026;
if (!Array.isArray(topFiveLists2026)) {
    throw new Error("Top-five lists must be an array");
}
const timelineIntroductions = window.timelineIntroductions;
if (!timelineIntroductions || typeof timelineIntroductions !== "object") {
    throw new Error("Timeline introductions must be an object");
}

const firstTimelineYear = 2024;
const currentTimelineYear = new Date().getFullYear();
const timelineYears = new Set();

function validateEntryContent(entry, label) {
    if (typeof entry.text !== "string") {
        throw new Error(`Timeline text must be a string for ${label}`);
    }
    if (typeof entry.title !== "string" || entry.title.trim() === "") {
        throw new Error(`Timeline entry needs a title for ${label}`);
    }
    if (!Array.isArray(entry.media)) {
        throw new Error(`Timeline media must be an array for ${label}`);
    }

    const imageCount = entry.media.filter(media => media.type === "image").length;
    if (imageCount > 4
        || entry.media.some(media => {
            if (media.type === "image" || media.type === "video") {
                return !media.src;
            }
            return media.type !== "youtube" || !media.videoId;
        })) {
        throw new Error(`Timeline media must use up to four images and valid video sources for ${label}`);
    }
}

for (let year = firstTimelineYear; year <= Math.max(2027, currentTimelineYear); year += 1) {
    timelineYears.add(year);
}

for (const entry of timelineEntries) {
    const yearOnly = typeof entry.date === "string" && /^\d{4}$/.test(entry.date);
    const hasFullDate = typeof entry.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(entry.date);
    const date = hasFullDate ? new Date(`${entry.date}T00:00:00`) : null;
    if (!yearOnly && (!hasFullDate
        || Number.isNaN(date.getTime())
        || date.toISOString().slice(0, 10) !== entry.date)) {
        throw new Error(`Invalid timeline date: ${entry.date}`);
    }
    validateEntryContent(entry, entry.date);
    timelineYears.add(Number(entry.date.slice(0, 4)));
}

for (const entry of topFiveLists2026) {
    validateEntryContent(entry, `top five ${entry.title}`);
}

const yearTabs = document.querySelector("#yearTabs");
const monthNav = document.querySelector("#monthNav");
const timelinePanels = document.querySelector("#timelinePanels");
const yearContext = document.querySelector("#yearContext");
const yearIntroductionText = document.querySelector("#yearIntroductionText");
const yearFloatingControls = document.querySelector("#yearFloatingControls");
const yearFloatingMusic = document.querySelector("#yearFloatingMusic");
let activeYearAudio = null;
const sortedYears = [...timelineYears].sort((a, b) => a - b);
const sortedEntries = [...timelineEntries].sort((a, b) => {
    const yearOrder = a.date.slice(0, 4).localeCompare(b.date.slice(0, 4));
    if (yearOrder !== 0) {
        return yearOrder;
    }

    const dateOrder = a.date.localeCompare(b.date);
    return a.date.startsWith("2027") ? -dateOrder : dateOrder;
});

for (const year of sortedYears) {
    const introduction = timelineIntroductions[year];
    if (!introduction
        || typeof introduction.text !== "string"
        || typeof introduction.musicSrc !== "string"
        || introduction.musicSrc === ""
        || !Array.isArray(introduction.media)
        || introduction.media.some(media => {
            return (media.type !== "image" && media.type !== "video") || !media.src;
        })) {
        throw new Error(`Invalid timeline introduction for ${year}`);
    }
}

function renderMonthNavigation(monthTargets, year) {
    monthNav.replaceChildren();
    if (monthTargets.size === 0) {
        monthNav.hidden = true;
        return;
    }

    const label = document.createElement("span");
    label.className = "month-nav-label";
    label.textContent = "Jump to:";
    monthNav.append(label);

    for (const [month, targetId] of monthTargets) {
        const link = document.createElement("a");
        link.className = "month-nav-link";
        link.href = `#${targetId}`;
        link.textContent = new Date(`${month}-01T00:00:00`).toLocaleDateString(undefined, {
            month: "long"
        });
        monthNav.append(link);
    }

    if (year === 2026) {
        const link = document.createElement("a");
        link.className = "month-nav-link";
        link.href = "#topFive2026";
        link.textContent = "Top 5 of 2026";
        monthNav.append(link);
    }

    monthNav.hidden = false;
}

function createMedia(media) {
    if (media.type === "youtube") {
        const element = document.createElement("iframe");
        element.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(media.videoId)}`;
        element.title = media.title || "YouTube video";
        element.loading = "lazy";
        element.referrerPolicy = "strict-origin-when-cross-origin";
        element.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
        element.allowFullscreen = true;
        return element;
    }

    const element = media.type === "video"
        ? document.createElement("video")
        : document.createElement("img");

    element.src = media.src;
    if (media.type === "video") {
        element.controls = true;
        element.preload = "metadata";
        element.title = media.alt || media.title || "Timeline video";
        if (media.poster) {
            element.poster = media.poster;
        }
    } else {
        element.alt = media.alt;
        element.loading = "lazy";
    }
    return element;
}

function createTimelineItem(entry) {
    const item = document.createElement("article");
    item.className = "timeline-item";

    const heading = document.createElement("header");
    heading.className = "timeline-item-heading";

    const title = document.createElement("h3");
    title.className = "timeline-title";
    title.textContent = entry.title;

    const date = document.createElement("time");
    date.dateTime = entry.date;
    date.textContent = entry.date.length === 4
        ? entry.date
        : new Date(`${entry.date}T00:00:00`).toLocaleDateString(undefined, {
            year: "numeric",
            month: "long",
            day: "numeric"
        });

    const meta = document.createElement("div");
    meta.className = "timeline-meta";
    meta.append(date);
    heading.append(title, meta);

    const card = document.createElement("div");
    card.className = "timeline-item-card";

    const media = document.createElement("div");
    media.className = "timeline-media";
    if (entry.media.length === 0) {
        const empty = document.createElement("p");
        empty.className = "timeline-media-empty";
        empty.textContent = "Add images, a video, or a YouTube video in mediaList/assets.";
        media.append(empty);
    } else {
        for (const asset of entry.media) {
            media.append(createMedia(asset));
        }
    }

    const copy = document.createElement("div");
    copy.className = "timeline-copy";
    if (entry.withNowl) {
        const companion = document.createElement("p");
        companion.className = "timeline-with";
        companion.textContent = "With Nowl";
        copy.append(companion);

        const divider = document.createElement("hr");
        divider.className = "timeline-with-divider";
        copy.append(divider);
    }

    if (entry.text) {
        const text = document.createElement("p");
        text.textContent = entry.text;
        copy.append(text);
    } else {
        const placeholder = document.createElement("p");
        placeholder.className = "timeline-copy-empty";
        placeholder.textContent = "Add your thoughts about this entry in the code.";
        copy.append(placeholder);
    }
    card.append(media, copy);
    item.append(heading, card);
    return item;
}

function stopActiveYearAudio() {
    if (activeYearAudio) {
        activeYearAudio.pause();
        activeYearAudio = null;
    }
}

function createYearContext(year) {
    const introduction = timelineIntroductions[year];
    const controls = document.createDocumentFragment();
    const floatingMusic = document.createElement("div");
    floatingMusic.className = "year-floating-music";
    // both visible buttons control one track so their labels stay in sync.
    const musicButtons = [];

    const audio = document.createElement("audio");
    audio.preload = "none";
    audio.src = introduction.musicSrc;
    audio.hidden = true;

    function createMusicButton() {
        const button = document.createElement("button");
        button.className = "year-music-button";
        button.type = "button";
        button.textContent = "▶ Play music";
        button.title = `Play ${year} music`;
        button.setAttribute("aria-label", `Play ${year} music`);
        button.setAttribute("aria-pressed", "false");
        musicButtons.push(button);
        return button;
    }

    function updateMusicButtons(text, label, pressed) {
        for (const button of musicButtons) {
            button.textContent = text;
            button.setAttribute("aria-label", label);
            button.setAttribute("aria-pressed", String(pressed));
        }
    }

    const timelineMusicButton = createMusicButton();
    const floatingMusicButton = createMusicButton();

    async function toggleMusic() {
        if (!audio.paused) {
            audio.pause();
            if (activeYearAudio === audio) {
                activeYearAudio = null;
            }
            updateMusicButtons("▶ Play music", `Play ${year} music`, false);
            return;
        }

        stopActiveYearAudio();
        activeYearAudio = audio;
        try {
            await audio.play();
            if (activeYearAudio !== audio) {
                return;
            }
            if (audio.ended) {
                activeYearAudio = null;
                updateMusicButtons("▶ Play music", `Play ${year} music`, false);
                return;
            }
            updateMusicButtons("⏸ Pause music", `Pause ${year} music`, true);
        } catch (error) {
            if (activeYearAudio !== audio) {
                return;
            }
            activeYearAudio = null;
            const needsLocalServer = window.location.protocol === "file:";
            const text = needsLocalServer ? "Use local server" : "Music unavailable";
            const label = needsLocalServer
                ? "Use a local server to play music"
                : `${year} music is unavailable`;
            for (const button of musicButtons) {
                button.disabled = true;
                button.textContent = text;
                button.title = needsLocalServer
                    ? "Serve this site over HTTP to play local music"
                    : `Could not play ${year} music`;
                button.setAttribute("aria-label", label);
            }
            console.error(`Unable to play music for ${year}`, error);
        }
    }

    for (const button of musicButtons) {
        button.addEventListener("click", toggleMusic);
    }

    audio.addEventListener("ended", () => {
        if (activeYearAudio === audio) {
            activeYearAudio = null;
        }
        updateMusicButtons("▶ Play music", `Play ${year} music`, false);
    });

    floatingMusic.append(floatingMusicButton);
    const timelineControls = document.createElement("div");
    timelineControls.className = "year-timeline-controls";
    timelineControls.append(timelineMusicButton);
    if (introduction.postUrl) {
        const blueskyLink = document.createElement("a");
        blueskyLink.className = "year-bluesky-link";
        blueskyLink.href = introduction.postUrl;
        blueskyLink.target = "_blank";
        blueskyLink.rel = "noopener noreferrer";
        blueskyLink.setAttribute("aria-label", `Open the ${year} introductory post on Bluesky`);
        blueskyLink.title = "Open introductory post on Bluesky";

        const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
        icon.setAttribute("viewBox", "0 0 24 24");
        icon.setAttribute("aria-hidden", "true");
        icon.setAttribute("focusable", "false");
        const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
        path.setAttribute("d", "M5.202 2.857C7.954 4.922 10.913 9.11 12 11.358c1.087-2.247 4.046-6.436 6.798-8.501C20.783 1.366 24 .213 24 3.883c0 .732-.42 6.156-.667 7.037-.856 3.061-3.978 3.842-6.755 3.37 4.854.826 6.089 3.562 3.422 6.299-5.065 5.196-7.28-1.304-7.847-2.97-.104-.305-.152-.448-.153-.327 0-.121-.05.022-.153.327-.568 1.666-2.782 8.166-7.847 2.97-2.667-2.737-1.432-5.473 3.422-6.3-2.777.473-5.899-.308-6.755-3.369C.42 10.04 0 4.615 0 3.883c0-3.67 3.217-2.517 5.202-1.026");
        icon.append(path);
        blueskyLink.append(icon);
        timelineControls.append(blueskyLink);
    }
    timelineControls.append(audio);
    controls.append(timelineControls);

    if (introduction.media.length > 0) {
        const media = document.createElement("div");
        media.className = "year-introduction-media";
        for (const asset of introduction.media) {
            media.append(createMedia(asset));
        }
        controls.append(media);
    }

    const text = document.createElement("h3");
    text.className = "year-introduction-copy";
    text.textContent = introduction.text;
    return { controls, music: floatingMusic, text };
}

function createTopFiveSection() {
    const section = document.createElement("section");
    section.className = "top-five-section";
    section.id = "topFive2026";
    section.setAttribute("aria-label", "Top fives of 2026");

    const heading = document.createElement("h3");
    heading.className = "top-five-section-title";
    const toggle = document.createElement("button");
    toggle.className = "top-five-section-toggle";
    toggle.type = "button";
    toggle.textContent = "Top 5 of 2026";
    toggle.setAttribute("aria-controls", "topFiveLists2026");
    toggle.setAttribute("aria-expanded", "false");

    const lists = document.createElement("div");
    lists.className = "top-five-lists";
    lists.id = "topFiveLists2026";
    lists.hidden = true;
    for (const entry of topFiveLists2026) {
        const card = document.createElement("article");
        card.className = "top-five-card";

        const title = document.createElement("h4");
        title.className = "top-five-title";
        title.textContent = entry.title;

        const media = document.createElement("div");
        media.className = "top-five-media";
        for (const asset of entry.media) {
            media.append(createMedia(asset));
        }

        const copy = document.createElement("div");
        copy.className = "top-five-copy";
        const text = document.createElement("p");
        text.textContent = entry.text;
        copy.append(text);

        const content = document.createElement("div");
        content.className = "top-five-card-content";
        if (entry.media.some(asset => asset.type === "image")) {
            content.append(media, copy);
        } else {
            content.append(copy, media);
        }

        card.append(title, content);
        lists.append(card);
    }

    toggle.addEventListener("click", () => {
        const opening = lists.hidden;
        lists.hidden = !opening;
        toggle.setAttribute("aria-expanded", String(opening));
    });

    heading.append(toggle);
    section.append(heading, lists);
    return section;
}

for (const year of sortedYears) {
    const tab = document.createElement("button");
    const panel = document.createElement("section");
    const panelId = `timeline-${year}`;
    const entriesForYear = sortedEntries.filter(entry => entry.date.startsWith(String(year)));

    tab.className = "year-tab";
    tab.type = "button";
    tab.textContent = String(year);
    tab.setAttribute("aria-controls", panelId);
    tab.setAttribute("aria-expanded", "false");

    panel.className = "timeline-panel";
    panel.id = panelId;
    panel.setAttribute("aria-label", `${year} timeline`);
    panel.hidden = true;

    const topFiveSection = year === 2026 ? createTopFiveSection() : null;

    const timeline = document.createElement("div");
    timeline.className = "timeline";
    const monthTargets = new Map();
    if (entriesForYear.length === 0) {
        const empty = document.createElement("p");
        empty.className = "timeline-empty";
        empty.textContent = "No entries for this year yet.";
        timeline.append(empty);
    } else {
        for (const entry of entriesForYear) {
            const item = createTimelineItem(entry);
            if (entry.date.length > 4) {
                const month = entry.date.slice(0, 7);
                if (!monthTargets.has(month)) {
                    item.id = `timeline-${year}-${month}`;
                    monthTargets.set(month, item.id);
                }
            }
            timeline.append(item);
        }
    }
    panel.append(timeline);
    if (topFiveSection) {
        panel.append(topFiveSection);
    }

    tab.addEventListener("click", () => {
        stopActiveYearAudio();
        const opening = panel.hidden;
        for (const otherTab of yearTabs.querySelectorAll(".year-tab")) {
            otherTab.setAttribute("aria-expanded", "false");
        }
        for (const otherPanel of timelinePanels.querySelectorAll(".timeline-panel")) {
            otherPanel.hidden = true;
        }
        panel.hidden = !opening;
        tab.setAttribute("aria-expanded", String(opening));
        if (opening) {
            const introduction = createYearContext(year);
            yearContext.replaceChildren(introduction.controls);
            yearContext.hidden = false;
            yearFloatingMusic.replaceChildren(introduction.music);
            yearFloatingControls.hidden = false;
            yearIntroductionText.replaceChildren(introduction.text);
            yearIntroductionText.hidden = false;
            renderMonthNavigation(monthTargets, year);
        } else {
            yearContext.replaceChildren();
            yearContext.hidden = true;
            yearFloatingMusic.replaceChildren();
            yearFloatingControls.hidden = true;
            yearIntroductionText.replaceChildren();
            yearIntroductionText.hidden = true;
            monthNav.replaceChildren();
            monthNav.hidden = true;
        }
    });

    yearTabs.append(tab);
    timelinePanels.append(panel);
}
