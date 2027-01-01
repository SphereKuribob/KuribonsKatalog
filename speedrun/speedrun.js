const speedrunSections = [
    { min: 1, max: 1, title: "1st place" },
    { min: 2, max: 2, title: "2nd place" },
    { min: 3, max: 3, title: "3rd place" },
    { min: 4, max: Infinity, title: "4th onward" }
];

const speedrunContainer = document.querySelector("#speedrunSections");

function getYouTubeVideoId(video) {
    const url = new URL(video);
    if (url.hostname === "youtu.be") {
        return url.pathname.slice(1);
    }
    if (url.hostname === "youtube.com" || url.hostname === "www.youtube.com") {
        return url.searchParams.get("v");
    }
    return null;
}

function getPlacementLabel(placement) {
    const lastTwoDigits = placement % 100;
    const suffix = lastTwoDigits >= 11 && lastTwoDigits <= 13
        ? "th"
        : ({ 1: "st", 2: "nd", 3: "rd" }[placement % 10] || "th");
    return `${placement}${suffix}`;
}

function createRunCard(run) {
    const article = document.createElement("article");
    article.className = "speedrun-card";

    const title = document.createElement("h3");
    title.className = "speedrun-title";
    title.textContent = run.title;

    const details = document.createElement("dl");
    details.className = "speedrun-details";
    for (const [label, value] of [
        ["Game", run.game],
        ["Category", run.category],
        ["Date", new Date(`${run.date}T00:00:00`).toLocaleDateString()],
        ["Placement", getPlacementLabel(run.placement)]
    ]) {
        const group = document.createElement("div");
        const term = document.createElement("dt");
        term.textContent = label;
        const description = document.createElement("dd");
        description.textContent = value;
        if (label === "Date") {
            const time = document.createElement("time");
            time.dateTime = run.date;
            time.textContent = value;
            description.replaceChildren(time);
        }
        group.append(term, description);
        details.append(group);
    }

    const videoId = getYouTubeVideoId(run.video);
    const embedUrl = videoId
        ? `https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoId)}`
        : null;
    // file previews use clickable thumbnails because youtube rejects file-origin embeds.
    const useEmbed = Boolean(embedUrl) && window.location.protocol !== "file:";
    const video = useEmbed
        ? document.createElement("iframe")
        : document.createElement("a");
    if (useEmbed) {
        video.src = embedUrl;
        video.title = `${run.game} - ${run.category} speedrun video`;
        video.loading = "lazy";
        video.referrerPolicy = "strict-origin-when-cross-origin";
        video.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
        video.allowFullscreen = true;
    } else {
        video.href = run.video;
        video.target = "_blank";
        video.rel = "noopener noreferrer";
        video.textContent = "Watch run video";
        if (videoId) {
            const thumbnail = document.createElement("img");
            thumbnail.src = `https://img.youtube.com/vi/${encodeURIComponent(videoId)}/hqdefault.jpg`;
            thumbnail.alt = `Watch ${run.game} - ${run.category} on YouTube`;
            thumbnail.addEventListener("error", () => {
                video.textContent = "Watch run video";
            }, { once: true });
            video.replaceChildren(thumbnail);
        }
    }
    video.className = "speedrun-video";

    article.append(title, details, video);
    if (useEmbed) {
        const watchLink = document.createElement("a");
        watchLink.className = "speedrun-watch-link";
        watchLink.href = run.video;
        watchLink.target = "_blank";
        watchLink.rel = "noopener noreferrer";
        watchLink.textContent = "Watch on YouTube";
        article.append(watchLink);
    }
    return article;
}

for (const sectionData of speedrunSections) {
    const runs = speedrunRecords
        .filter(run => run.placement >= sectionData.min && run.placement <= sectionData.max)
        .sort((a, b) => b.date.localeCompare(a.date));
    const section = document.createElement("section");
    section.className = "speedrun-rank-section";

    const heading = document.createElement("h2");
    heading.textContent = `${sectionData.title} (${runs.length})`;
    section.append(heading);

    const cards = document.createElement("div");
    cards.className = "speedrun-cards";
    for (const run of runs) {
        cards.append(createRunCard(run));
    }
    section.append(cards);
    speedrunContainer.append(section);
}
