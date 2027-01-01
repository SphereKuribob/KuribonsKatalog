const homeMusicButtons = [...document.querySelectorAll(".home-music-button")];
const homeAudio = new Audio("src/audio/crashHOME.mp3");
// both buttons control one audio element so their labels stay in sync.
let playbackRequest = 0;

homeAudio.preload = "none";

function updateHomeMusicButtons(text, label, pressed) {
    for (const button of homeMusicButtons) {
        button.textContent = text;
        button.setAttribute("aria-label", label);
        button.setAttribute("aria-pressed", String(pressed));
    }
}

async function toggleHomeMusic() {
    if (!homeAudio.paused) {
        playbackRequest += 1;
        homeAudio.pause();
        updateHomeMusicButtons("▶ Play music", "Play home music", false);
        return;
    }

    const request = ++playbackRequest;
    try {
        await homeAudio.play();
        if (request !== playbackRequest) {
            return;
        }
        updateHomeMusicButtons("⏸ Pause music", "Pause home music", true);
    } catch (error) {
        if (request !== playbackRequest) {
            return;
        }
        const needsLocalServer = window.location.protocol === "file:";
        const text = needsLocalServer ? "Use local server" : "Music unavailable";
        const label = needsLocalServer
            ? "Use a local server to play music"
            : "Home music is unavailable";
        for (const button of homeMusicButtons) {
            button.disabled = true;
            button.textContent = text;
            button.title = needsLocalServer
                ? "Serve this site over HTTP to play local music"
                : "Could not play home music";
            button.setAttribute("aria-label", label);
        }
        console.error("Unable to play home music", error);
    }
}

for (const button of homeMusicButtons) {
    button.addEventListener("click", toggleHomeMusic);
}

homeAudio.addEventListener("ended", () => {
    playbackRequest += 1;
    updateHomeMusicButtons("▶ Play music", "Play home music", false);
});