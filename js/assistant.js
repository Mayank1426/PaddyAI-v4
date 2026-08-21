
// =====================================================
// PaddyAI - AI ASSISTANT
// =====================================================

console.log("PaddyAI assistant.js loaded");


document.addEventListener("DOMContentLoaded", function () {

    console.log("Assistant DOM loaded");


    // =====================================================
    // ELEMENTS
    // =====================================================

    const chatContainer =
        document.getElementById("chatContainer");

    const chatInput =
        document.getElementById("chatInput");

    const sendMessage =
        document.getElementById("sendMessage");

    const botOptions =
        document.querySelectorAll(".bot-option");


    // =====================================================
    // BACKEND
    // =====================================================

    const API_BASE_URL =
        (window.location.origin && window.location.origin.startsWith("http")) ? window.location.origin : "http://127.0.0.1:5000";


    // =====================================================
    // STORAGE
    // =====================================================

    const AI_CONTEXT_KEY =
        "paddyAI_ai_context";

    const LANGUAGE_KEY =
        "paddyAI_language";


    // =====================================================
    // GET LANGUAGE
    // =====================================================

    function getCurrentLanguage() {

        const language =
            localStorage.getItem(
                LANGUAGE_KEY
            );

        if (
            language === "hi" ||
            language === "hindi"
        ) {

            return "hi";

        }

        return "en";
    }


    // =====================================================
    // GET ANALYSIS CONTEXT
    // =====================================================

    function getAIContext() {
        const data = localStorage.getItem(AI_CONTEXT_KEY);
        if (data) {
            try {
                return JSON.parse(data);
            } catch (error) {
                console.error("AI context error:", error);
            }
        }

        const disease = localStorage.getItem("paddyAI_disease");
        if (disease) {
            return {
                disease: disease,
                confidence: localStorage.getItem("paddyAI_confidence") || "",
                diseaseType: localStorage.getItem("paddyAI_diseaseType") || "",
                about: localStorage.getItem("paddyAI_about") || "",
                symptoms: localStorage.getItem("paddyAI_symptoms") || "[]",
                prevention: localStorage.getItem("paddyAI_prevention") || "[]",
                management: localStorage.getItem("paddyAI_management") || "[]"
            };
        }

        return null;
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


        message.innerHTML = `

            <div class="message-avatar" translate="no">
                👨‍🌾
            </div>

            <div class="message-content">

                <div class="message-header">
                    <strong>You</strong>
                </div>

                <p></p>

            </div>

        `;


        const paragraph =
            message.querySelector("p");


        paragraph.textContent =
            text;


        chatContainer.appendChild(
            message
        );


        scrollChat();

    }


    // =====================================================
    // SPEECH SYNTHESIS (TEXT-TO-SPEECH)
    // =====================================================

    let currentUtterance = null;
    let currentSpeakingBtn = null;

    function speakText(cleanText, button) {
        if (!('speechSynthesis' in window)) {
            alert("Text-to-speech is not supported in your browser.");
            return;
        }

        // Toggle OFF if already speaking this button
        if (window.speechSynthesis.speaking && currentSpeakingBtn === button) {
            window.speechSynthesis.cancel();
            resetSpeakerButton(button);
            currentSpeakingBtn = null;
            currentUtterance = null;
            return;
        }

        // Stop any active speech from other messages
        window.speechSynthesis.cancel();
        if (currentSpeakingBtn) {
            resetSpeakerButton(currentSpeakingBtn);
        }

        // Clean markdown symbols for natural speech reading
        const textToRead = String(cleanText || "")
            .replace(/<[^>]*>/g, '')
            .replace(/\*\*/g, '')
            .replace(/#/g, '')
            .replace(/\[([^\]]+)\]\([^\)]+\)/g, '$1')
            .replace(/\|/g, ' ');

        const utterance = new SpeechSynthesisUtterance(textToRead);
        utterance.rate = 0.95;

        const isHindi = /[\u0900-\u097F]/.test(cleanText) || getCurrentLanguage() === "hi";
        utterance.lang = isHindi ? "hi-IN" : "en-US";

        setSpeakerActive(button);
        currentSpeakingBtn = button;
        currentUtterance = utterance;

        utterance.onend = function () {
            resetSpeakerButton(button);
            if (currentSpeakingBtn === button) {
                currentSpeakingBtn = null;
                currentUtterance = null;
            }
        };

        utterance.onerror = function () {
            resetSpeakerButton(button);
            if (currentSpeakingBtn === button) {
                currentSpeakingBtn = null;
                currentUtterance = null;
            }
        };

        window.speechSynthesis.speak(utterance);
    }

    function setSpeakerActive(button) {
        button.classList.add("playing");
        button.innerHTML = `<span class="speaker-icon" translate="no">⏹️</span> <span class="speaker-text">Stop</span>`;
        button.setAttribute("title", "Stop reading");
    }

    function resetSpeakerButton(button) {
        button.classList.remove("playing");
        button.innerHTML = `<span class="speaker-icon" translate="no">🔊</span> <span class="speaker-text">Listen</span>`;
        button.setAttribute("title", "Listen to response");
    }

    // =====================================================
    // ADD BOT MESSAGE
    // =====================================================

    function addBotMessage(text) {

        if (!chatContainer) {
            return;
        }

        const message =
            document.createElement("div");

        message.className =
            "chat-message bot-message";

        message.innerHTML = `
            <div class="message-avatar" translate="no">
                🤖
            </div>

            <div class="message-content">
                <div class="message-header">
                    <strong>PaddyAI</strong>
                    <button type="button" class="speaker-btn" title="Listen to response">
                        <span class="speaker-icon" translate="no">🔊</span>
                        <span class="speaker-text">Listen</span>
                    </button>
                </div>

                <p></p>
            </div>
        `;

        const paragraph =
            message.querySelector("p");

        const formattedText = String(text || "")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
            .replace(/\n/g, "<br>");

        paragraph.innerHTML = formattedText;

        const speakerBtn = message.querySelector(".speaker-btn");
        if (speakerBtn) {
            speakerBtn.addEventListener("click", function () {
                speakText(text, speakerBtn);
            });
        }

        chatContainer.appendChild(
            message
        );

        scrollChat();
    }


    // =====================================================
    // TYPING MESSAGE
    // =====================================================

    function addTypingMessage() {

        if (!chatContainer) {
            return null;
        }


        const message =
            document.createElement("div");

        message.className =
            "chat-message bot-message typing-message";


        message.innerHTML = `

            <div class="message-avatar" translate="no">
                🤖
            </div>

            <div class="message-content">

                <div class="message-header">
                    <strong>PaddyAI</strong>
                </div>

                <p>Thinking...</p>

            </div>

        `;


        chatContainer.appendChild(
            message
        );


        scrollChat();


        return message;

    }


    // =====================================================
    // REMOVE TYPING MESSAGE
    // =====================================================

    function removeTypingMessage(
        message
    ) {

        if (
            message &&
            message.parentNode
        ) {

            message.parentNode.removeChild(
                message
            );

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
    // CLEAR INPUT
    // =====================================================

    function clearInput() {

        if (!chatInput) {
            return;
        }


        chatInput.value = "";

        chatInput.style.height =
            "auto";

    }


    // =====================================================
    // SEND MESSAGE TO BACKEND
    // =====================================================

    async function sendToAI(
        userMessage,
        option
    ) {

        const context =
            getAIContext();


        const language =
            getCurrentLanguage();


        const typingMessage =
            addTypingMessage();


        try {

            /*
             * Send the question and
             * current analysis context
             * to Flask.
             */

            const response =
                await fetch(
                    API_BASE_URL +
                    "/chat",
                    {

                        method: "POST",

                        headers: {

                            "Content-Type":
                                "application/json"

                        },

                        body:
                            JSON.stringify({

                                message:
                                    userMessage,

                                option:
                                    option || "",

                                language:
                                    language,

                                context:
                                    context || {}

                            })

                    }
                );


            /*
             * Read server response
             */

            const data =
                await response.json();


            removeTypingMessage(
                typingMessage
            );


            if (!response.ok) {

                throw new Error(
                    data.error ||
                    "Server error"
                );

            }


            /*
             * Accept common response
             * formats from Flask.
             */

            const reply =
                data.response ||
                data.answer ||
                data.message ||
                data.reply;


            if (!reply) {

                throw new Error(
                    "AI response was empty"
                );

            }


            addBotMessage(
                reply
            );


        } catch (error) {

            console.error(
                "AI request failed:",
                error
            );


            removeTypingMessage(
                typingMessage
            );


            addBotMessage(
                "Sorry, I could not connect to PaddyAI right now. Please try again."
            );

        }

    }


    // =====================================================
    // OPTION QUESTIONS
    // =====================================================

    function getOptionQuestion(
        option
    ) {

        const language =
            getCurrentLanguage();


        if (language === "hi") {

            switch (option) {

                case "disease":

                    return "मेरी फसल की बीमारी के बारे में जानकारी दें।";

                case "crop":

                    return "मेरी धान की फसल को बेहतर बनाने के लिए सुझाव दें।";

                case "management":

                    return "धान की फसल के प्रबंधन के बारे में सुझाव दें।";

                case "general":

                    return "मुझे धान की खेती के बारे में जानकारी चाहिए।";

                default:

                    return "मेरी मदद करें।";

            }

        }


        switch (option) {

            case "disease":

                return "Give me information about my crop disease.";

            case "crop":

                return "Give me recommendations to improve my paddy crop.";

            case "management":

                return "Give me paddy crop management recommendations.";

            case "general":

                return "I have a general question about paddy farming.";

            default:

                return "Please help me with my paddy crop.";

        }

    }


    // =====================================================
    // OPTION BUTTONS
    // =====================================================

    botOptions.forEach(
        function (button) {

            button.addEventListener(
                "click",
                function () {

                    const option =
                        button.dataset.option;


                    if (!option) {
                        return;
                    }


                    const question =
                        getOptionQuestion(
                            option
                        );


                    /*
                     * Show question in chat.
                     */

                    addUserMessage(
                        question
                    );


                    /*
                     * Send to AI.
                     */

                    sendToAI(
                        question,
                        option
                    );

                }
            );

        }
    );


    // =====================================================
    // SEND BUTTON
    // =====================================================

    if (sendMessage) {

        sendMessage.addEventListener(
            "click",
            function () {

                sendUserInput();

            }
        );

    }


    // =====================================================
    // SEND USER INPUT
    // =====================================================

    function sendUserInput() {

        if (!chatInput) {
            return;
        }


        const text =
            chatInput.value.trim();


        if (!text) {
            return;
        }


        addUserMessage(
            text
        );


        clearInput();


        sendToAI(
            text,
            "general"
        );

    }


    // =====================================================
    // ENTER TO SEND
    // =====================================================

    if (chatInput) {

        chatInput.addEventListener(
            "keydown",
            function (event) {

                /*
                 * Enter sends the message.
                 *
                 * Shift + Enter creates
                 * a new line.
                 */

                if (
                    event.key === "Enter" &&
                    !event.shiftKey
                ) {

                    event.preventDefault();

                    sendUserInput();

                }

            }
        );

    }


    // =====================================================
    // TEXTAREA AUTO HEIGHT
    // =====================================================

    if (chatInput) {

        chatInput.addEventListener(
            "input",
            function () {

                chatInput.style.height =
                    "auto";


                chatInput.style.height =
                    Math.min(
                        chatInput.scrollHeight,
                        120
                    ) + "px";

            }
        );

    }


    // =====================================================
    // SHOW ANALYSIS CONTEXT
    // =====================================================

    function showAnalysisContext() {

        const context =
            getAIContext();


        if (!context) {

            console.log(
                "No previous crop analysis found."
            );

            return;

        }


        console.log(
            "Current PaddyAI analysis:",
            context
        );

    }


    // Bind speaker button on initial bot message
    const initialSpeakerBtn = document.querySelector(".chat-message.bot-message .speaker-btn");
    const initialMsgParagraph = document.querySelector(".chat-message.bot-message p");
    if (initialSpeakerBtn && initialMsgParagraph) {
        initialSpeakerBtn.addEventListener("click", function () {
            speakText(initialMsgParagraph.textContent, initialSpeakerBtn);
        });
    }

    console.log(
        "PaddyAI assistant ready"
    );

});

