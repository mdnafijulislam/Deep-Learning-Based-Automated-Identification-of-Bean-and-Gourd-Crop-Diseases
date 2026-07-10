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