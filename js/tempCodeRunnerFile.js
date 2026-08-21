
// =====================================================
// PaddyAI - AI ASSISTANT
// =====================================================

console.log("PaddyAI assistant.js loaded");


// =====================================================
// CONFIGURATION
// =====================================================

const CHAT_API_URL =
    "http://127.0.0.1:5000/chat";


// =====================================================
// ELEMENTS
// =====================================================

const chatContainer =
    document.getElementById("chatContainer");

const chatInput =
    document.getElementById("chatInput");

const sendButton =
    document.getElementById("sendMessage");


// =====================================================
// GET CURRENT / SELECTED LANGUAGE
// =====================================================

function getSelectedLanguage() {

    const language =
        localStorage.getItem("paddyLanguage") ||
        localStorage.getItem("paddyAI_language");

    if (
        language === "hi" ||
        language === "hindi"
    ) {
        return "hi";
    }

    return "en";
}


// =====================================================
// DETECT LANGUAGE FROM USER MESSAGE
// =====================================================

function detectLanguage(text) {

    if (!text) {
        return getSelectedLanguage();
    }


    const hindiCharacters =
        text.match(/[\u0900-\u097F]/g);

    const englishCharacters =
        text.match(/[A-Za-z]/g);


    const hindiCount =
        hindiCharacters
            ? hindiCharacters.length
            : 0;

    const englishCount =
        englishCharacters
            ? englishCharacters.length
            : 0;


    if (hindiCount > englishCount) {
        return "hi";
    }


    if (englishCount > hindiCount) {
        return "en";
    }


    return getSelectedLanguage();
}


// =====================================================
// GET AI CONTEXT FROM PREVIOUS CROP ANALYSIS
// =====================================================

function getAIContext() {

    const data =
        localStorage.getItem(
            "paddyAI_ai_context"
        );


    if (!data) {

        return null;

    }


    try {

        const context =
            JSON.parse(data);


        if (
            !context ||
            typeof context !== "object"
        ) {

            return null;

        }


        return context;

    }

    catch (error) {

        console.error(
            "AI context JSON error:",
            error
        );

        return null;

    }

}


// =====================================================
// ADD USER MESSAGE
// =====================================================

function addUserMessage(text) {

    if (!chatContainer) {
        return;
    }


    const message =
        document.createElement("div");

    message.className =
        "chat-message user-message";


    const content =
        document.createElement("div");

    content.className =
        "message-content";


    const paragraph =
        document.createElement("p");

    paragraph.textContent =
        text;


    content.appendChild(
        paragraph
    );


    message.appendChild(
        content
    );


    chatContainer.appendChild(
        message
    );


    scrollChat();

}


// =====================================================
// ADD BOT MESSAGE
// =====================================================

function addBotMessage(title, text) {

    if (!chatContainer) {
        return;
    }


    const message =
        document.createElement("div");

    message.className =
        "chat-message bot-message";


    const formattedText =
        formatAIResponse(text);


    message.innerHTML = `

        <div class="message-avatar">
            🤖
        </div>

        <div class="message-content">

            <div class="message-header">

                <strong>
                    PaddyAI
                </strong>

                <button
                    type="button"
                    class="message-speaker"
                    aria-label="Read aloud"
                    title="Read aloud"
                >
                    🔊
                </button>

            </div>

            <strong class="message-title">
                ${escapeHTML(title)}
            </strong>

            <div class="ai-response">
                ${formattedText}
            </div>

        </div>

    `;


    chatContainer.appendChild(
        message
    );


    // =================================================
    // SPEAKER BUTTON
    // =================================================

    const speakerButton =
        message.querySelector(
            ".message-speaker"
        );


    if (speakerButton) {

        speakerButton.addEventListener(
            "click",
            function () {

                const speechText =
                    getPlainTextFromMessage(
                        message
                    );


                toggleSpeech(
                    speechText,
                    speakerButton
                );

            }
        );

    }


    scrollChat();

}


// =====================================================
// FORMAT AI RESPONSE
// =====================================================

function formatAIResponse(text) {

    if (!text) {
        return "";
    }


    let safeText =
        escapeHTML(
            String(text)
        );


    // =================================================
    // HEADINGS
    // =================================================

    safeText =
        safeText.replace(
            /^### (.+)$/gm,
            "<h4>$1</h4>"
        );


    // =================================================
    // BULLET LISTS
    // =================================================

    const lines =
        safeText.split("\n");


    let html = "";

    let inList = false;


    lines.forEach(
        function (line) {

            const trimmed =
                line.trim();


            // Empty line

            if (!trimmed) {

                if (inList) {

                    html += "</ul>";

                    inList = false;

                }

                return;

            }


            // Bullet

            if (
                trimmed.startsWith("- ") ||
                trimmed.startsWith("* ")
            ) {

                if (!inList) {

                    html += "<ul>";

                    inList = true;

                }


                const item =
                    trimmed.substring(2);


                html +=
                    `<li>${item}</li>`;


                return;

            }


            // Close previous list

            if (inList) {

                html += "</ul>";

                inList = false;

            }


            // Heading

            if (
                trimmed.startsWith("<h4>")
            ) {

                html += trimmed;

                return;

            }


            // Normal paragraph

            html +=
                `<p>${trimmed}</p>`;

        }
    );


    if (inList) {

        html += "</ul>";

    }


    return html;

}


// =====================================================
// ESCAPE HTML
// =====================================================

function escapeHTML(text) {

    return String(text)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");

}


// =====================================================
// GET PLAIN TEXT FROM BOT MESSAGE
// =====================================================

function getPlainTextFromMessage(message) {

    const response =
        message.querySelector(
            ".ai-response"
        );


    if (!response) {
        return "";
    }


    return response.innerText.trim();

}


// =====================================================
// READ ALOUD / STOP
// =====================================================

function toggleSpeech(text, button) {

    if (!text) {
        return;
    }


    // =================================================
    // IF CURRENTLY SPEAKING → STOP
    // =================================================

    if (
        "speechSynthesis" in window &&
        window.speechSynthesis.speaking
    ) {

        window.speechSynthesis.cancel();

        resetAllSpeakerButtons();

        return;

    }


    // =================================================
    // CHECK SUPPORT
    // =================================================

    if (
        !("speechSynthesis" in window)
    ) {

        alert(
            "Read aloud is not supported in this browser."
        );

        return;

    }


    // =================================================
    // STOP OLD SPEECH
    // =================================================

    window.speechSynthesis.cancel();

    resetAllSpeakerButtons();


    // =================================================
    // DETECT LANGUAGE
    // =================================================

    const language =
        detectLanguage(text);


    const speech =
        new SpeechSynthesisUtterance(
            text
        );


    if (language === "hi") {

        speech.lang =
            "hi-IN";

    }

    else {

        speech.lang =
            "en-IN";

    }


    speech.rate =
        0.9;

    speech.pitch =
        1;

    speech.volume =
        1;


    // =================================================
    // CHANGE BUTTON TO STOP
    // =================================================

    if (button) {

        button.textContent =
            "⏹";

        button.title =
            "Stop";

        button.setAttribute(
            "aria-label",
            "Stop"
        );

    }


    // =================================================
    // SPEECH FINISHED
    // =================================================

    speech.onend =
        function () {

            resetAllSpeakerButtons();

        };


    speech.onerror =
        function () {

            resetAllSpeakerButtons();

        };


    // =================================================
    // SPEAK
    // =================================================

    window.speechSynthesis.speak(
        speech
    );

}


// =====================================================
// RESET SPEAKER BUTTONS
// =====================================================

function resetAllSpeakerButtons() {

    const buttons =
        document.querySelectorAll(
            ".message-speaker"
        );


    buttons.forEach(
        function (button) {

            button.textContent =
                "🔊";

            button.title =
                "Read aloud";

            button.setAttribute(
                "aria-label",
                "Read aloud"
            );

        }
    );

}


// =====================================================
// TYPING MESSAGE
// =====================================================

function addTypingMessage() {

    if (!chatContainer) {
        return;
    }


    const message =
        document.createElement("div");

    message.className =
        "chat-message bot-message";

    message.id =
        "paddyTyping";


    const language =
        getSelectedLanguage();


    message.innerHTML = `

        <div class="message-avatar">
            🤖
        </div>

        <div class="message-content">

            <div class="message-header">

                <strong>
                    PaddyAI
                </strong>

            </div>

            <p>
                ${
                    language === "hi"
                        ? "सोच रहा हूँ..."
                        : "Thinking..."
                }
            </p>

        </div>

    `;


    chatContainer.appendChild(
        message
    );


    scrollChat();

}


// =====================================================
// REMOVE TYPING MESSAGE
// =====================================================

function removeTypingMessage() {

    const typing =
        document.getElementById(
            "paddyTyping"
        );


    if (typing) {

        typing.remove();

    }

}


// =====================================================
// SCROLL CHAT
// =====================================================

function scrollChat() {

    if (!chatContainer) {
        return;
    }


    chatContainer.scrollTop =
        chatContainer.scrollHeight;

}


// =====================================================
// SEND MESSAGE TO FLASK
// =====================================================

async function sendToAI(userText) {

    // =================================================
    // DETECT USER LANGUAGE
    // =================================================

    const language =
        detectLanguage(
            userText
        );


    localStorage.setItem(
        "paddyLanguage",
        language
    );


    // =================================================
    // GET PREVIOUS CROP RESULT
    // =================================================

    const aiContext =
        getAIContext();


    console.log(
        "AI context being sent:",
        aiContext
    );


    try {

        addTypingMessage();


        // =================================================
        // SEND QUESTION + CROP CONTEXT
        // =================================================

        const response =
            await fetch(
                CHAT_API_URL,
                {

                    method: "POST",

                    headers: {
                        "Content-Type":
                            "application/json"
                    },

                    body: JSON.stringify({

                        message:
                            userText,

                        language:
                            language,

                        context:
                            aiContext

                    })

                }
            );


        if (!response.ok) {

            const errorText =
                await response.text();


            throw new Error(
                `Server error ${response.status}: ${errorText}`
            );

        }


        const data =
            await response.json();


        removeTypingMessage();


        if (!data.success) {

            throw new Error(
                data.error ||
                "AI response failed"
            );

        }


        addBotMessage(

            language === "hi"
                ? "PaddyAI का उत्तर"
                : "PaddyAI Response",

            data.response

        );

    }

    catch (error) {

        removeTypingMessage();


        console.error(
            "AI chat error:",
            error
        );


        const errorLanguage =
            detectLanguage(
                userText
            );


        addBotMessage(

            "Error",

            errorLanguage === "hi"

                ? "अभी AI से उत्तर प्राप्त नहीं हो सका। कृपया थोड़ी देर बाद प्रयास करें।"

                : "I could not get a response from the AI right now. Please try again."

        );

    }

}


// =====================================================
// SEND USER MESSAGE
// =====================================================

async function sendMessage() {

    if (!chatInput) {
        return;
    }


    const text =
        chatInput.value.trim();


    if (!text) {
        return;
    }


    // =================================================
    // PREVENT MULTIPLE REQUESTS
    // =================================================

    if (
        sendButton &&
        sendButton.disabled
    ) {

        return;

    }


    // =================================================
    // SHOW USER MESSAGE
    // =================================================

    addUserMessage(
        text
    );


    // =================================================
    // CLEAR INPUT
    // =================================================

    chatInput.value =
        "";


    // =================================================
    // DISABLE BUTTON
    // =================================================

    if (sendButton) {

        sendButton.disabled =
            true;

    }


    await sendToAI(
        text
    );


    // =================================================
    // ENABLE BUTTON
    // =================================================

    if (sendButton) {

        sendButton.disabled =
            false;

    }


    chatInput.focus();

}


// =====================================================
// BOT OPTION PROMPTS
// =====================================================

const optionPrompts = {

    disease: {

        en:
            "I want help with a paddy crop disease. Ask me what symptoms I am seeing and guide me about the possible disease, causes, prevention and management.",

        hi:
            "मुझे धान की फसल में रोग के बारे में मदद चाहिए। पहले मुझसे लक्षण पूछें और फिर संभावित रोग, कारण, बचाव और प्रबंधन के बारे में हिंदी में मार्गदर्शन दें।"

    },


    crop: {

        en:
            "I want recommendations to improve my paddy crop. Ask me the important details about my crop and provide suitable cultivation recommendations.",

        hi:
            "मैं अपनी धान की फसल को बेहतर बनाना चाहता हूँ। मेरी फसल के बारे में आवश्यक जानकारी पूछें और हिंदी में उचित खेती संबंधी सलाह दें।"

    },


    management: {

        en:
            "I need help with paddy crop management, including irrigation, fertilizer, weeds and disease prevention. Ask what I need help with.",

        hi:
            "मुझे धान की फसल के प्रबंधन में मदद चाहिए, जैसे सिंचाई, उर्वरक, खरपतवार और रोग से बचाव। पहले पूछें कि मुझे किस विषय में मदद चाहिए और हिंदी में उत्तर दें।"

    },


    general: {

        en:
            "I have a general question about paddy farming.",

        hi:
            "मेरा धान की खेती से संबंधित एक सामान्य प्रश्न है। कृपया हिंदी में मेरी सहायता करें।"

    }

};


// =====================================================
// BOT OPTION BUTTONS
// =====================================================

function setupBotOptions() {

    const options =
        document.querySelectorAll(
            ".bot-option"
        );


    options.forEach(
        function (option) {

            option.addEventListener(
                "click",
                async function () {

                    const type =
                        this.dataset.option;


                    const language =
                        getSelectedLanguage();


                    const prompt =
                        optionPrompts[type];


                    if (!prompt) {

                        console.error(
                            "Unknown option:",
                            type
                        );

                        return;

                    }


                    const message =
                        prompt[language] ||
                        prompt.en;


                    const optionTitle =
                        this.querySelector(
                            "strong"
                        );


                    addUserMessage(
                        optionTitle
                            ? optionTitle.textContent.trim()
                            : "Assistant"
                    );


                    await sendToAI(
                        message
                    );

                }
            );

        }
    );

}


// =====================================================
// ENTER KEY
// =====================================================

function setupInput() {

    if (!chatInput) {
        return;
    }


    chatInput.addEventListener(
        "keydown",
        function (event) {

            if (
                event.key === "Enter" &&
                !event.shiftKey
            ) {

                event.preventDefault();

                sendMessage();

            }

        }
    );

}


// =====================================================
// SEND BUTTON
// =====================================================

function setupSendButton() {

    if (!sendButton) {
        return;
    }


    sendButton.addEventListener(
        "click",
        sendMessage
    );

}


// =====================================================
// STOP SPEECH WHEN LEAVING PAGE
// =====================================================

window.addEventListener(
    "beforeunload",
    function () {

        if (
            "speechSynthesis" in window
        ) {

            window.speechSynthesis.cancel();

        }

    }
);


// =====================================================
// INITIALIZE
// =====================================================

document.addEventListener(
    "DOMContentLoaded",
    function () {

        setupBotOptions();

        setupInput();

        setupSendButton();


        // =================================================
        // SHOW CURRENT ANALYSIS CONTEXT IN CONSOLE
        // =================================================

        const context =
            getAIContext();


        if (context) {

            console.log(
                "Current crop analysis context:",
                context
            );

        }

        else {

            console.log(
                "No crop analysis context available."
            );

        }


        console.log(
            "PaddyAI AI Assistant initialized"
        );

    }
);

