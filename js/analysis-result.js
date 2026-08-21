// =====================================================
// PaddyAI - Analysis Result
// =====================================================

console.log("PaddyAI analysis-result.js loaded");


// =====================================================
// ELEMENTS
// =====================================================

const diseaseName = document.getElementById("diseaseName");
const diseaseType = document.getElementById("diseaseType");
const confidence = document.getElementById("confidence");

const uploadedImage = document.getElementById("uploadedImage");
const heatmapImage = document.getElementById("heatmapImage");
const heatmapFallback = document.getElementById("heatmapFallback");

const aboutTitle = document.getElementById("aboutTitle");
const aboutDisease = document.getElementById("aboutDisease");

const readResultBtn = document.getElementById("readResultBtn");
const readAboutBtn = document.getElementById("readAboutBtn");
const askAiBtn = document.getElementById("askAiBtn");


// =====================================================
// LOAD RESULT
// =====================================================

function loadAnalysisResult() {

    console.log("Loading analysis result...");


    // -----------------------------------------------
    // DISEASE
    // -----------------------------------------------

    const disease =
        localStorage.getItem("paddyAI_disease");

    const confidenceValue =
        localStorage.getItem("paddyAI_confidence");

    const diseaseTypeValue =
        localStorage.getItem("paddyAI_diseaseType");

    const about =
        localStorage.getItem("paddyAI_about");


    // -----------------------------------------------
    // IMAGE & HEATMAP
    // -----------------------------------------------

    const savedImage =
        localStorage.getItem("paddyAI_uploaded_image") || localStorage.getItem("paddyAI_server_image");

    const savedHeatmap =
        localStorage.getItem("paddyAI_heatmap");


    console.log("Disease:", disease);
    console.log("Confidence:", confidenceValue);
    console.log("Disease type:", diseaseTypeValue);
    console.log("Saved image exists:", !!savedImage);
    console.log("Saved heatmap exists:", !!savedHeatmap);


    // -----------------------------------------------
    // SET DISEASE
    // -----------------------------------------------

    if (disease && diseaseName) {

        diseaseName.textContent =
            disease;

    }


    // -----------------------------------------------
    // SET CONFIDENCE
    // -----------------------------------------------

    if (confidenceValue && confidence) {

        confidence.textContent =
            confidenceValue;

    }


    // -----------------------------------------------
    // SET DISEASE TYPE
    // -----------------------------------------------

    if (
        diseaseTypeValue &&
        diseaseType
    ) {

        diseaseType.textContent =
            diseaseTypeValue;

    }


    // -----------------------------------------------
    // ABOUT
    // -----------------------------------------------

    if (disease && aboutTitle) {

        aboutTitle.textContent =
            "About " + disease;

    }


    if (about && aboutDisease) {

        aboutDisease.textContent =
            about;

    }


    // -----------------------------------------------
    // SET UPLOADED IMAGE
    // -----------------------------------------------

    if (
        savedImage &&
        uploadedImage
    ) {

        uploadedImage.src =
            savedImage;


        uploadedImage.style.display =
            "block";


        console.log(
            "Uploaded image loaded successfully"
        );

    }
    else {

        console.warn(
            "No uploaded image found in localStorage"
        );


        if (uploadedImage) {

            uploadedImage.style.display =
                "none";

        }

    }


    // -----------------------------------------------
    // SET AI HEATMAP IMAGE
    // -----------------------------------------------

    if (savedHeatmap && heatmapImage) {

        heatmapImage.src =
            savedHeatmap;

        heatmapImage.style.display =
            "block";

        if (heatmapFallback) {

            heatmapFallback.style.display =
                "none";

        }

        console.log(
            "AI Heatmap loaded successfully"
        );

    } else if (heatmapFallback) {

        heatmapFallback.style.display =
            "block";

    }

}


// =====================================================
// READ ALOUD
// =====================================================

function speakText(text) {

    if (!text) {
        return;
    }


    // Stop previous speech

    window.speechSynthesis.cancel();


    const speech =
        new SpeechSynthesisUtterance(text);


    speech.lang =
        "en-IN";


    speech.rate =
        0.9;


    speech.pitch =
        1;


    window.speechSynthesis.speak(
        speech
    );

}


// =====================================================
// RESULT READ ALOUD
// =====================================================

if (readResultBtn) {

    readResultBtn.addEventListener(
        "click",
        function () {

            const disease =
                diseaseName
                    ? diseaseName.textContent
                    : "";

            const confidenceText =
                confidence
                    ? confidence.textContent
                    : "";

            const text =
                "Analysis completed. " +
                "Detected disease is " +
                disease +
                ". Confidence is " +
                confidenceText +
                ".";


            speakText(text);

        }
    );

}


// =====================================================
// ABOUT READ ALOUD
// =====================================================

if (readAboutBtn) {

    readAboutBtn.addEventListener(
        "click",
        function () {

            const title =
                aboutTitle
                    ? aboutTitle.textContent
                    : "";

            const description =
                aboutDisease
                    ? aboutDisease.textContent
                    : "";


            speakText(
                title +
                ". " +
                description
            );

        }
    );

}


// =====================================================
// ASK AI
// =====================================================

if (askAiBtn) {

    askAiBtn.addEventListener(
        "click",
        function () {

            window.location.href =
                "assistant.html";

        }
    );

}


// =====================================================
// INITIALIZE
// =====================================================

document.addEventListener(
    "DOMContentLoaded",
    function () {

        loadAnalysisResult();

    }
);