// ==========================================
// PaddyAI - HISTORY PAGE JAVASCRIPT
// ==========================================

console.log("PaddyAI history.js loaded!");


// ==========================================
// ELEMENTS
// ==========================================

const historyList = document.getElementById("historyList");
const emptyHistory = document.getElementById("emptyHistory");


// ==========================================
// LANGUAGE CONTENT
// ==========================================

const historyTranslations = {

    english: {

        pageTitle: "History",

        pageDescription:
            "Your previous crop analysis results",

        emptyTitle:
            "No Analysis Yet",

        emptyText:
            "Your crop analysis history will appear here.",

        viewResult:
            "View Result →",

        delete:
            "Delete",

        confidence:
            "Confidence",

        confirmDelete:
            "Delete this analysis?"

    },


    hindi: {

        pageTitle:
            "इतिहास",

        pageDescription:
            "आपके पिछले फसल विश्लेषण के परिणाम",

        emptyTitle:
            "अभी कोई विश्लेषण नहीं",

        emptyText:
            "आपके फसल विश्लेषण का इतिहास यहाँ दिखाई देगा।",

        viewResult:
            "परिणाम देखें →",

        delete:
            "हटाएँ",

        confidence:
            "विश्वसनीयता",

        confirmDelete:
            "क्या आप यह विश्लेषण हटाना चाहते हैं?"

    }

};


// ==========================================
// GET CURRENT LANGUAGE
// ==========================================

function getCurrentLanguage() {

    const language =
        localStorage.getItem("paddyLanguage");

    if (language === "hi") {
        return "hindi";
    }

    return "english";
}


// ==========================================
// GET HISTORY
// ==========================================

function getHistory() {

    const history =
        localStorage.getItem("paddyAI_history");

    if (!history) {
        return [];
    }

    try {

        const parsed =
            JSON.parse(history);

        if (!Array.isArray(parsed)) {
            return [];
        }

        return parsed;

    }

    catch (error) {

        console.error(
            "History data error:",
            error
        );

        return [];

    }

}


// ==========================================
// SAVE HISTORY
// ==========================================

function saveHistory(history) {

    localStorage.setItem(
        "paddyAI_history",
        JSON.stringify(history)
    );

}


// ==========================================
// UPDATE STATIC PAGE TEXT
// ==========================================

function updatePageLanguage() {

    const language =
        getCurrentLanguage();

    const text =
        historyTranslations[language];


    // Page title

    const pageTitle =
        document.querySelector(
            ".history-page-title"
        );

    if (pageTitle) {
        pageTitle.textContent =
            text.pageTitle;
    }


    // Heading

    const heading =
        document.querySelector(
            ".history-heading h2"
        );

    if (heading) {

        heading.textContent =
            language === "hindi"
                ? "आपकी फसल का इतिहास"
                : "Your Crop History";

    }


    const description =
        document.querySelector(
            ".history-heading p"
        );

    if (description) {

        description.textContent =
            text.pageDescription;

    }


    // Empty history

    if (emptyHistory) {

        const emptyTitle =
            emptyHistory.querySelector("h3");

        const emptyText =
            emptyHistory.querySelector("p");


        if (emptyTitle) {
            emptyTitle.textContent =
                text.emptyTitle;
        }


        if (emptyText) {
            emptyText.textContent =
                text.emptyText;
        }

    }

}


// ==========================================
// DISPLAY HISTORY
// ==========================================

function displayHistory() {

    if (!historyList) {
        return;
    }


    const language =
        getCurrentLanguage();

    const text =
        historyTranslations[language];


    const history =
        getHistory();


    // Remove existing dynamically
    // generated cards

    historyList.innerHTML = "";


    // ======================================
    // EMPTY HISTORY
    // ======================================

    if (history.length === 0) {

        if (emptyHistory) {

            emptyHistory.style.display =
                "block";

        }

        return;

    }


    // Hide empty message

    if (emptyHistory) {

        emptyHistory.style.display =
            "none";

    }


    // ======================================
    // CREATE HISTORY CARDS
    // ======================================

    history.forEach(
        (item, index) => {


            // ==================================
            // CARD
            // ==================================

            const card =
                document.createElement(
                    "article"
                );

            card.className =
                "history-card";


            // ==================================
            // IMAGE
            // ==================================

            const imageContainer =
                document.createElement(
                    "div"
                );

            imageContainer.className =
                "history-image";


            if (item.image) {

                const image =
                    document.createElement(
                        "img"
                    );

                image.src =
                    item.image;

                image.alt =
                    "Paddy leaf";

                image.onerror =
                    function () {

                        image.style.display =
                            "none";

                        imageContainer.textContent =
                            "🌾";

                    };


                imageContainer.appendChild(
                    image
                );

            }

            else {

                imageContainer.textContent =
                    "🌾";

            }


            // ==================================
            // INFO
            // ==================================

            const info =
                document.createElement(
                    "div"
                );

            info.className =
                "history-info";


            // ==================================
            // TOP ROW
            // ==================================

            const top =
                document.createElement(
                    "div"
                );

            top.className =
                "history-top";


            const diseaseArea =
                document.createElement(
                    "div"
                );


            const disease =
                document.createElement(
                    "h3"
                );

            disease.textContent =
                item.disease ||
                "Unknown Disease";


            const diseaseType =
                document.createElement(
                    "span"
                );

            diseaseType.className =
                item.disease ===
                "Healthy Leaf"
                    ? "healthy-type"
                    : "disease-type";


            diseaseType.textContent =
                item.type ||
                (
                    item.disease ===
                    "Healthy Leaf"
                        ? "No Disease"
                        : "Disease"
                );


            diseaseArea.appendChild(
                disease
            );

            diseaseArea.appendChild(
                diseaseType
            );


            // ==================================
            // CONFIDENCE
            // ==================================

            const confidence =
                document.createElement(
                    "span"
                );

            confidence.className =
                "confidence";

            confidence.textContent =
                item.confidence ||
                "—";


            top.appendChild(
                diseaseArea
            );

            top.appendChild(
                confidence
            );


            // ==================================
            // DATE
            // ==================================

            const date =
                document.createElement(
                    "p"
                );

            date.className =
                "history-date";

            date.textContent =
                item.date ||
                "";


            // ==================================
            // ACTIONS
            // ==================================

            const actions =
                document.createElement(
                    "div"
                );

            actions.className =
                "history-actions";


            // ==================================
            // VIEW BUTTON
            // ==================================

            const viewButton =
                document.createElement(
                    "button"
                );

            viewButton.type =
                "button";

            // IMPORTANT:
            // Must match CSS

            viewButton.className =
                "view-result";

            viewButton.textContent =
                text.viewResult;


            viewButton.addEventListener(
                "click",
                function () {

                    localStorage.setItem("paddyAI_disease", item.disease || "Unknown");
                    localStorage.setItem("paddyAI_confidence", item.confidence || "0%");
                    localStorage.setItem("paddyAI_diseaseType", item.class_name || item.type || "unknown");
                    localStorage.setItem("paddyAI_about", item.about || "");
                    if (item.image) localStorage.setItem("paddyAI_uploaded_image", item.image);
                    if (item.heatmap) localStorage.setItem("paddyAI_heatmap", item.heatmap);
                    localStorage.setItem("paddyAI_selected_result", JSON.stringify(item));

                    window.location.href =
                        "analysis-result.html";

                }
            );


            // ==================================
            // DELETE BUTTON
            // ==================================

            const deleteButton =
                document.createElement(
                    "button"
                );

            deleteButton.type =
                "button";

            // IMPORTANT:
            // Must match CSS

            deleteButton.className =
                "delete-result";

            deleteButton.textContent =
                text.delete;


            deleteButton.addEventListener(
                "click",
                function () {

                    if (
                        !confirm(
                            text.confirmDelete
                        )
                    ) {

                        return;

                    }


                    const currentHistory =
                        getHistory();


                    currentHistory.splice(
                        index,
                        1
                    );


                    saveHistory(
                        currentHistory
                    );


                    displayHistory();

                }
            );


            // ==================================
            // BUILD ACTIONS
            // ==================================

            actions.appendChild(
                viewButton
            );

            actions.appendChild(
                deleteButton
            );


            // ==================================
            // BUILD INFO
            // ==================================

            info.appendChild(
                top
            );

            info.appendChild(
                date
            );

            info.appendChild(
                actions
            );


            // ==================================
            // BUILD CARD
            // ==================================

            card.appendChild(
                imageContainer
            );

            card.appendChild(
                info
            );


            historyList.appendChild(
                card
            );

        }
    );

}


// ==========================================
// LANGUAGE BUTTON
// ==========================================

document.addEventListener(
    "click",
    function (event) {

        const button =
            event.target.closest(
                ".lang-toggle button"
            );


        if (!button) {
            return;
        }


        // app.js changes language first

        setTimeout(
            function () {

                updatePageLanguage();

                displayHistory();

            },
            100
        );

    }
);


// ==========================================
// PAGE LOAD
// ==========================================

document.addEventListener(
    "DOMContentLoaded",
    function () {

        console.log(
            "Loading PaddyAI history..."
        );


        updatePageLanguage();

        displayHistory();

    }
);