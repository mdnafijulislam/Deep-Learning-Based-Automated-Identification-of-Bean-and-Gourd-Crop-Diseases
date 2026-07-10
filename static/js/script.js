const fileInput = document.getElementById("leafImage");
const previewBox = document.getElementById("previewBox");
const previewImage = document.getElementById("previewImage");
const dropZone = document.getElementById("dropZone");

function showPreview(file) {
    if (!file) return;

    const reader = new FileReader();

    reader.onload = function (event) {
        previewImage.src = event.target.result;
        previewBox.style.display = "block";
    };

    reader.readAsDataURL(file);
}

if (fileInput) {
    fileInput.addEventListener("change", function () {
        const file = fileInput.files[0];
        showPreview(file);
    });
}

if (dropZone) {
    dropZone.addEventListener("dragover", function (event) {
        event.preventDefault();
        dropZone.classList.add("drag-over");
    });

    dropZone.addEventListener("dragleave", function () {
        dropZone.classList.remove("drag-over");
    });

    dropZone.addEventListener("drop", function (event) {
        event.preventDefault();
        dropZone.classList.remove("drag-over");

        const files = event.dataTransfer.files;

        if (files.length > 0) {
            fileInput.files = files;
            showPreview(files[0]);
        }
    });
}

function printResult() {
    setTimeout(() => {
        window.print();
    }, 300);
}

/* --------------------------------------------------
   PWA Service Worker Registration
-------------------------------------------------- */
if ("serviceWorker" in navigator) {
    window.addEventListener("load", function () {
        navigator.serviceWorker
            .register("/service-worker.js")
            .then(function (registration) {
                console.log("Service Worker registered:", registration.scope);
            })
            .catch(function (error) {
                console.log("Service Worker registration failed:", error);
            });
    });
}

/* --------------------------------------------------
   PWA Install Prompt
-------------------------------------------------- */
let deferredPrompt = null;

const pwaInstallCard = document.getElementById("pwaInstallCard");
const installPwaBtn = document.getElementById("installPwaBtn");

window.addEventListener("beforeinstallprompt", function (event) {
    event.preventDefault();
    deferredPrompt = event;

    if (pwaInstallCard) {
        pwaInstallCard.style.display = "flex";
    }
});

if (installPwaBtn) {
    installPwaBtn.addEventListener("click", async function () {
        if (!deferredPrompt) {
            alert("Install option is not available yet. On mobile, open browser menu and choose Add to Home Screen.");
            return;
        }

        deferredPrompt.prompt();

        const choiceResult = await deferredPrompt.userChoice;

        if (choiceResult.outcome === "accepted") {
            console.log("User accepted PWA install");
        } else {
            console.log("User dismissed PWA install");
        }

        deferredPrompt = null;

        if (pwaInstallCard) {
            pwaInstallCard.style.display = "none";
        }
    });
}

window.addEventListener("appinstalled", function () {
    if (pwaInstallCard) {
        pwaInstallCard.style.display = "none";
    }

    console.log("AgroVision PWA installed");
});