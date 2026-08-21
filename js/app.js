
// =====================================================
// PaddyAI - Automatic Translation System
// =====================================================

console.log(
    "PaddyAI app.js loaded"
);


// =====================================================
// API
// =====================================================

const TRANSLATION_API =
    ((window.location.origin && window.location.origin.startsWith("http")) ? window.location.origin : "http://127.0.0.1:5000") + "/translate";

const LOCAL_HINDI_DICTIONARY = {
    "PaddyAI": "पैडी-एआई",
    "Home": "मुख्य पृष्ठ",
    "Check Crop": "फसल जाँच",
    "Check My Crop": "फसल जाँचें",
    "AI Assistant": "एआई सहायक",
    "History": "इतिहास",
    "My History": "मेरा इतिहास",
    "Experts": "विशेषज्ञ",
    "Our Experts": "हमारे विशेषज्ञ",
    "Local Experts": "स्थानीय कृषि विशेषज्ञ",
    "Chat": "चैट",
    "Camera": "कैमरा",
    "Expert": "विशेषज्ञ",
    "Smart AI for Healthy Paddy": "स्वस्थ धान के लिए स्मार्ट एआई",
    "Better Yield, Better Future": "बेहतर पैदावार, बेहतर भविष्य",
    "Smart Paddy, Stronger Farmers.": "स्मार्ट धान, मजबूत किसान।",
    "Quick Actions": "त्वरित कार्य",
    "Detect Disease": "रोग पहचानें",
    "Upload leaf image": "पत्ती की फोटो अपलोड करें",
    "Ask AI Assistant": "एआई सहायक से पूछें",
    "Chat with PaddyAI": "पैडी-एआई से चैट करें",
    "View History": "इतिहास देखें",
    "Your past results": "आपके पिछले परिणाम",
    "Talk to Expert": "विशेषज्ञ से बात करें",
    "Get advice from agriculture experts": "कृषि विशेषज्ञों से सलाह लें",
    "Tips for Better Results": "बेहतर परिणामों के लिए सुझाव",
    "Use a clear and focused photo": "स्पष्ट और केंद्रित फोटो का प्रयोग करें",
    "Capture the affected area": "प्रभावित हिस्से की फोटो लें",
    "Ensure good lighting": "अच्छी रोशनी सुनिश्चित करें",
    "Upload a single leaf": "केवल एक पत्ती अपलोड करें",
    "Tap to upload photo of paddy leaf": "धान की पत्ती की फोटो अपलोड करने के लिए टैप करें",
    "Supports: JPG, PNG": "समर्थित प्रारूप: JPG, PNG",
    "Gallery": "गैलरी",
    "Tips for better results:": "बेहतर परिणामों के लिए सुझाव:",
    "Take a clear and focused photo": "स्पष्ट और केंद्रित फोटो लें",
    "Analyze Now": "अभी विश्लेषण करें",
    "Selected Paddy Leaf Photo": "चयनित धान की पत्ती की फोटो",
    "Remove Photo": "फोटोएं हटाएं",
    "Hello! I'm PaddyAI": "नमस्ते! मैं पैडी-एआई हूँ",
    "How can I help you with your paddy crop?": "मैं आपकी धान की फसल में क्या सहायता कर सकता हूँ?",
    "Choose what you need": "अपनी आवश्यकता अनुसार विकल्प चुनें",
    "Disease Recommendation": "रोग समाधान व सिफारिशें",
    "Get help about crop diseases": "फसल रोगों के बारे में जानकारी लें",
    "Crop Recommendation": "फसल सिफारिशें",
    "Improve your paddy crop": "अपनी धान की फसल बेहतर बनाएं",
    "Crop Management": "फसल प्रबंधन",
    "Ask about farming practices": "खेती के तरीकों के बारे में पूछें",
    "General Question": "सामान्य प्रश्न",
    "Ask PaddyAI anything": "पैडी-एआई से कुछ भी पूछें",
    "Select an option above or type your question below.": "ऊपर दिए गए विकल्पों में से चुनें या नीचे अपना प्रश्न टाइप करें।",
    "Ask PaddyAI...": "पैडी-एआई से पूछें...",
    "Connect with Local Expert": "स्थानीय कृषि विशेषज्ञ से जुड़ें",
    "GPS Nearby Krishi Vigyan Kendra & Experts": "जीपीएस द्वारा नजदीकी कृषि विज्ञान केंद्र और विशेषज्ञ",
    "PaddyAI provides AI-based information. For serious crop problems, consult an agriculture expert.": "पैडी-एआई एआई आधारित जानकारी प्रदान करता है। गंभीर समस्या के लिए कृषि विशेषज्ञ से परामर्श लें।",
    "Listen": "सुनें",
    "Stop": "रोकें",
    "Analysis Completed!": "विश्लेषण पूरा हुआ!",
    "Detected Disease": "पहचानी गई बीमारी",
    "Confidence": "विश्वसनीयता",
    "Uploaded Image": "अपलोड की गई फोटो",
    "AI Heatmap": "एआई हीटमैप",
    "High": "अधिक",
    "Low": "कम",
    "About Rice Blast": "धान के ब्लास्ट रोग के बारे में",
    "About Bacterial Leaf Blight": "जीवाणु युक्त पत्ती अंगमारी के बारे में",
    "About Brown Spot": "भूरा धब्बा रोग के बारे में",
    "Ask AI for more details →": "अधिक जानकारी के लिए एआई से पूछें →",
    "Connect with a Local Expert": "स्थानीय कृषि विशेषज्ञ से जुड़ें",
    "Get advice from agriculture experts near you.": "अपने नजदीकी कृषि विशेषज्ञों से सलाह लें।",
    "Find Experts Near You": "अपने पास के विशेषज्ञ खोजें",
    "Allow location access to find nearby agriculture experts.": "नजदीकी कृषि विशेषज्ञों को खोजने के लिए लोकेशन की अनुमति दें।",
    "Find Experts Near Me": "मेरे पास के विशेषज्ञ खोजें",
    "Nearby Experts": "नजदीकी विशेषज्ञ",
    "Find experts based on your location": "अपनी लोकेशन के आधार पर विशेषज्ञ खोजें",
    "Your Crop History": "आपकी फसल का इतिहास",
    "Your previous crop analysis results": "आपके पिछले फसल विश्लेषण के परिणाम",
    "No Analysis Yet": "अभी कोई विश्लेषण नहीं",
    "Your crop analysis history will appear here.": "आपके फसल विश्लेषण का इतिहास यहाँ दिखाई देगा।",
    "View Result →": "परिणाम देखें →",
    "Delete": "हटाएँ",
    "All": "सभी",
    "Crop Check": "फसल जाँच",
    "AI Chat": "एआई चैट",
    "Expert Chat": "विशेषज्ञ चैट",
    "Bacterial Leaf Blight": "जीवाणु युक्त पत्ती अंगमारी (बैक्टीरियल लीफ ब्लाइट)",
    "Rice Blast": "धान का ब्लास्ट रोग",
    "Brown Spot": "भूरा धब्बा रोग (ब्राउन स्पॉट)",
    "Tungro": "टुंग्रो वायरस रोग",
    "Healthy Leaf": "स्वस्थ धान की पत्ती",
    "Healthy": "स्वस्थ पत्ती"
};

// =====================================================
// STATE
// =====================================================

let originalTexts = [];

let currentLanguage =
    localStorage.getItem(
        "paddyLanguage"
    ) || "en";

let translationRunning = false;


// =====================================================
// GET TEXT NODES
// =====================================================

function getTextNodes() {

    const walker =
        document.createTreeWalker(

            document.body,

            NodeFilter.SHOW_TEXT,

            {

                acceptNode: function (node) {

                    const parent =
                        node.parentElement;

                    if (!parent) {

                        return NodeFilter.FILTER_REJECT;

                    }


                    const tag =
                        parent.tagName.toLowerCase();


                    // Ignore scripts

                    if (
                        tag === "script" ||
                        tag === "style" ||
                        tag === "noscript"
                    ) {

                        return NodeFilter.FILTER_REJECT;

                    }


                    // Ignore empty text

                    if (
                        !node.textContent.trim()
                    ) {

                        return NodeFilter.FILTER_REJECT;

                    }


                    // Ignore SVG

                    if (
                        parent.closest("svg")
                    ) {

                        return NodeFilter.FILTER_REJECT;

                    }


                    // Ignore translation buttons and non-translatable containers
                    if (
                        parent.closest(".lang-toggle") ||
                        parent.closest('[translate="no"]') ||
                        parent.closest(".no-translate") ||
                        parent.closest(".assistant-avatar") ||
                        parent.closest(".message-avatar") ||
                        parent.closest(".bot-option-icon") ||
                        parent.closest(".speaker-btn") ||
                        parent.closest(".speaker-icon") ||
                        parent.closest(".logo") ||
                        parent.closest(".crop-camera-icon") ||
                        parent.closest(".result-icon") ||
                        parent.closest(".camera-button")
                    ) {
                        return NodeFilter.FILTER_REJECT;
                    }

                    // Ignore text nodes that do NOT contain letters (e.g. standalone emojis, digits, symbols)
                    const trimmed = node.textContent.trim();
                    const hasLetters = /\p{L}/u.test(trimmed);
                    if (!hasLetters) {
                        return NodeFilter.FILTER_REJECT;
                    }

                    return NodeFilter.FILTER_ACCEPT;
                }
            }
        );


    const nodes = [];

    let node;


    while (
        (node = walker.nextNode())
    ) {

        nodes.push(node);

    }


    return nodes;
}


// =====================================================
// SAVE ORIGINAL TEXT
// =====================================================

function saveOriginalTexts() {

    const nodes =
        getTextNodes();


    originalTexts =
        nodes.map(
            function (node) {

                return {

                    node: node,

                    text: node.textContent

                };

            }
        );


    console.log(
        "Original text nodes:",
        originalTexts.length
    );

}


// =====================================================
// RESTORE ENGLISH
// =====================================================

function restoreEnglish() {

    originalTexts.forEach(
        function (item) {

            if (
                item.node &&
                item.node.isConnected
            ) {

                item.node.textContent =
                    item.text;

            }

        }
    );


    console.log(
        "English restored"
    );

}


// =====================================================
// CACHE KEY
// =====================================================

function getCacheKey(
    text,
    language
) {

    return (
        "paddyAI_translation_" +
        language +
        "_" +
        text
    );

}


// =====================================================
// GET CACHE
// =====================================================

function getCachedTranslation(
    text,
    language
) {
    if (language === "hi" && text && LOCAL_HINDI_DICTIONARY[text.trim()]) {
        return LOCAL_HINDI_DICTIONARY[text.trim()];
    }

    try {

        return localStorage.getItem(
            getCacheKey(
                text,
                language
            )
        );

    }
    catch {

        return null;

    }

}


// =====================================================
// SAVE CACHE
// =====================================================

function saveCachedTranslation(
    text,
    language,
    translation
) {

    try {

        localStorage.setItem(

            getCacheKey(
                text,
                language
            ),

            translation

        );

    }
    catch (error) {

        console.warn(
            "Translation cache failed:",
            error
        );

    }

}


// =====================================================
// TRANSLATE BATCH
// =====================================================

async function translateBatch(
    texts,
    language
) {

    const response =
        await fetch(
            TRANSLATION_API,
            {

                method: "POST",

                headers: {

                    "Content-Type":
                        "application/json"

                },

                body: JSON.stringify({

                    texts: texts,

                    source: "en",

                    target: language

                })

            }
        );


    if (!response.ok) {

        const errorText =
            await response.text();

        throw new Error(
            "Translation server error " +
            response.status +
            ": " +
            errorText
        );

    }


    const data =
        await response.json();


    if (!data.success) {

        throw new Error(
            data.error ||
            "Translation failed"
        );

    }


    if (
        !Array.isArray(
            data.translations
        )
    ) {

        throw new Error(
            "Invalid translation response"
        );

    }


    return data.translations;

}


// =====================================================
// TRANSLATE PAGE
// =====================================================

async function translatePage(
    language
) {

    // -----------------------------------------------
    // ENGLISH
    // -----------------------------------------------

    if (
        language === "en"
    ) {

        restoreEnglish();

        return;

    }


    // -----------------------------------------------
    // ALREADY RUNNING
    // -----------------------------------------------

    if (translationRunning) {

        console.log(
            "Translation already running"
        );

        return;

    }


    // -----------------------------------------------
    // NO TEXT
    // -----------------------------------------------

    if (
        originalTexts.length === 0
    ) {

        console.warn(
            "No text available"
        );

        return;

    }


    translationRunning = true;


    try {

        console.log(
            "Translating page to:",
            language
        );


        // -------------------------------------------
        // PREPARE
        // -------------------------------------------

        const items =
            originalTexts.map(
                function (item, index) {

                    return {

                        index: index,

                        text:
                            item.text.trim(),

                        translation:
                            null

                    };

                }
            );


        // -------------------------------------------
        // CACHE
        // -------------------------------------------

        const missingItems = [];


        items.forEach(
            function (item) {

                if (!item.text) {

                    item.translation =
                        "";

                    return;

                }


                const cached =
                    getCachedTranslation(
                        item.text,
                        language
                    );


                if (cached !== null) {

                    item.translation =
                        cached;

                }
                else {

                    missingItems.push(
                        item
                    );

                }

            }
        );


        console.log(
            "Cached:",
            items.length -
            missingItems.length
        );


        console.log(
            "Need translation:",
            missingItems.length
        );


        // -------------------------------------------
        // BATCH
        // -------------------------------------------

        const BATCH_SIZE = 10;


        for (
            let start = 0;
            start < missingItems.length;
            start += BATCH_SIZE
        ) {

            const batch =
                missingItems.slice(
                    start,
                    start + BATCH_SIZE
                );


            const texts =
                batch.map(
                    function (item) {

                        return item.text;

                    }
                );


            console.log(
                "Sending translation batch..."
            );


            const translations =
                await translateBatch(
                    texts,
                    language
                );


            batch.forEach(
                function (
                    item,
                    index
                ) {

                    const translated =
                        translations[index];


                    if (
                        typeof translated ===
                        "string"
                    ) {

                        item.translation =
                            translated;


                        saveCachedTranslation(
                            item.text,
                            language,
                            translated
                        );

                    }
                    else {

                        item.translation =
                            item.text;

                    }

                }
            );


            // Small delay

            if (
                start + BATCH_SIZE <
                missingItems.length
            ) {

                await new Promise(
                    function (resolve) {

                        setTimeout(
                            resolve,
                            300
                        );

                    }
                );

            }

        }


        // -------------------------------------------
        // APPLY
        // -------------------------------------------

        items.forEach(
            function (item) {

                const originalItem =
                    originalTexts[
                        item.index
                    ];


                if (
                    !originalItem ||
                    !originalItem.node ||
                    !originalItem.node.isConnected
                ) {

                    return;

                }


                let translated =
                    item.translation;


                if (
                    typeof translated !==
                    "string"
                ) {

                    translated =
                        item.text;

                }


                const original =
                    originalItem.text;


                // Preserve whitespace

                const leadingMatch =
                    original.match(
                        /^\s*/
                    );

                const trailingMatch =
                    original.match(
                        /\s*$/
                    );


                const leading =
                    leadingMatch
                        ? leadingMatch[0]
                        : "";


                const trailing =
                    trailingMatch
                        ? trailingMatch[0]
                        : "";


                originalItem.node.textContent =
                    leading +
                    translated +
                    trailing;

            }
        );


        console.log(
            "Translation completed."
        );

    }
    catch (error) {

        console.error(
            "Translation error:",
            error
        );


        alert(
            "Translation failed. Make sure Flask is running."
        );

    }
    finally {

        translationRunning =
            false;

    }

}


// =====================================================
// UPDATE BUTTONS
// =====================================================

function updateLanguageButtons() {

    document
        .querySelectorAll(
            ".lang-toggle button"
        )
        .forEach(
            function (button) {

                button.classList.toggle(

                    "active",

                    button.dataset.lang ===
                    currentLanguage

                );

            }
        );

}


// =====================================================
// CHANGE LANGUAGE
// =====================================================

async function changeLanguage(
    language
) {

    if (!language) {
        return;
    }


    if (
        language ===
        currentLanguage
    ) {

        return;

    }


    console.log(
        "Language changed to:",
        language
    );


    currentLanguage =
        language;


    localStorage.setItem(
        "paddyLanguage",
        language
    );


    updateLanguageButtons();


    await translatePage(
        language
    );

}


// =====================================================
// SETUP BUTTONS
// =====================================================

function setupLanguageButtons() {

    const buttons =
        document.querySelectorAll(
            ".lang-toggle button"
        );


    buttons.forEach(
        function (button) {

            button.addEventListener(
                "click",
                async function (event) {

                    // Important:
                    // Language button must never
                    // submit a form.

                    event.preventDefault();
                    event.stopPropagation();


                    const language =
                        this.dataset.lang;


                    await changeLanguage(
                        language
                    );

                }
            );

        }
    );


    console.log(
        "Language buttons:",
        buttons.length
    );

}


// =====================================================
// INITIALIZE
// =====================================================

document.addEventListener(
    "DOMContentLoaded",
    async function () {

        console.log(
            "PaddyAI translation system started"
        );


        // Save English BEFORE translation

        saveOriginalTexts();


        // Setup buttons

        setupLanguageButtons();


        // Update active button

        updateLanguageButtons();


        // Restore saved language

        if (
            currentLanguage !== "en"
        ) {

            await translatePage(
                currentLanguage
            );

        }

    }
);

