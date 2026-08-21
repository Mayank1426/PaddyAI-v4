
// =====================================================
// PaddyAI - Check Crop
// Image Upload + Prediction
// =====================================================

console.log("PaddyAI check-crop.js loaded");


// =====================================================
// CONFIG
// =====================================================

const API_BASE_URL = "http://127.0.0.1:5000";


// =====================================================
// ELEMENTS
// =====================================================

const analyzeBtn =
    document.getElementById("analyzeBtn");

const leafImage =
    document.getElementById("leafImage");

const previewCard =
    document.getElementById("previewCard");

const previewImage =
    document.getElementById("previewImage");

const removeImage =
    document.getElementById("removeImage");


// =====================================================
// IMAGE PREVIEW
// =====================================================

if (leafImage) {

    leafImage.addEventListener(
        "change",
        function () {

            const file =
                this.files[0];

            if (!file) {
                return;
            }


            // Check image type

            if (!file.type.startsWith("image/")) {

                alert(
                    "Please select a valid image."
                );

                this.value = "";

                return;
            }


            // Preview

            const imageURL =
                URL.createObjectURL(file);

            if (previewImage) {

                previewImage.src =
                    imageURL;

            }


            if (previewCard) {

                previewCard.classList.add(
                    "show"
                );

            }


            // Save image for result page

            const reader =
                new FileReader();

            reader.onload =
                function (event) {

                    localStorage.setItem(
                        "paddyAI_uploaded_image",
                        event.target.result
                    );

                };

            reader.readAsDataURL(file);

        }
    );

}


// =====================================================
// REMOVE IMAGE
// =====================================================

if (removeImage) {

    removeImage.addEventListener(
        "click",
        function (event) {

            event.preventDefault();
            event.stopPropagation();


            if (leafImage) {

                leafImage.value = "";

            }


            if (previewImage) {

                previewImage.src = "";

            }


            if (previewCard) {

                previewCard.classList.remove(
                    "show"
                );

            }


            localStorage.removeItem(
                "paddyAI_uploaded_image"
            );

        }
    );

}


// =====================================================
// ANALYZE
// =====================================================

if (analyzeBtn) {

    analyzeBtn.addEventListener(
        "click",
        async function (event) {

            // VERY IMPORTANT
            event.preventDefault();
            event.stopPropagation();


            console.log(
                "Analyze button clicked"
            );


            // -----------------------------------------
            // CHECK IMAGE
            // -----------------------------------------

            if (
                !leafImage ||
                !leafImage.files ||
                !leafImage.files.length
            ) {

                alert(
                    "Please upload a paddy leaf image first."
                );

                return;

            }


            const file =
                leafImage.files[0];


            // -----------------------------------------
            // DISABLE BUTTON
            // -----------------------------------------

            analyzeBtn.disabled = true;


            const buttonText =
                analyzeBtn.querySelector("span");


            if (buttonText) {

                buttonText.textContent =
                    "Analyzing...";

            }


            try {

                // -------------------------------------
                // FORM DATA
                // -------------------------------------

                const formData =
                    new FormData();

                formData.append(
                    "image",
                    file
                );


                console.log(
                    "Sending image to Flask..."
                );


                // -------------------------------------
                // API REQUEST
                // -------------------------------------

                const response =
                    await fetch(
                        API_BASE_URL + "/predict",
                        {
                            method: "POST",
                            body: formData
                        }
                    );


                console.log(
                    "Response status:",
                    response.status
                );


                // -------------------------------------
                // RESPONSE
                // -------------------------------------

                const data =
                    await response.json();


                console.log(
                    "Prediction response:",
                    data
                );


                if (!response.ok) {

                    throw new Error(
                        data.error ||
                        "Prediction request failed"
                    );

                }


                if (!data.success) {

                    throw new Error(
                        data.error ||
                        "Prediction failed"
                    );

                }


                // -------------------------------------
                // GET PREDICTION
                // -------------------------------------

                const prediction =
                    data.prediction || {};

                const recommendation =
                    data.recommendation || {};


                // -------------------------------------
                // SAVE RESULT
                // -------------------------------------

                localStorage.setItem(
                    "paddyAI_disease",
                    prediction.disease || "Unknown"
                );


                localStorage.setItem(
                    "paddyAI_confidence",
                    String(
                        prediction.confidence ?? 0
                    ) + "%"
                );


                localStorage.setItem(
                    "paddyAI_diseaseType",
                    prediction.class || "Unknown"
                );


                localStorage.setItem(
                    "paddyAI_about",
                    recommendation.cause || ""
                );


                localStorage.setItem(
                    "paddyAI_symptoms",
                    JSON.stringify(
                        recommendation.symptoms || []
                    )
                );


                localStorage.setItem(
                    "paddyAI_prevention",
                    JSON.stringify(
                        recommendation.prevention || []
                    )
                );


                localStorage.setItem(
                    "paddyAI_management",
                    JSON.stringify(
                        recommendation.management || []
                    )
                );


                localStorage.setItem(
                    "paddyAI_recommendation",
                    JSON.stringify(
                        recommendation
                    )
                );


                // -------------------------------------
                // SAVE SERVER IMAGE
                // -------------------------------------

                if (data.image) {

                    localStorage.setItem(
                        "paddyAI_server_image",
                        data.image
                    );

                }


                // -------------------------------------
                // SAVE ANALYSIS TIME
                // -------------------------------------

                localStorage.setItem(
                    "paddyAI_analysis_time",
                    new Date().toISOString()
                );


                console.log(
                    "Result saved."
                );


                // -------------------------------------
                // OPEN RESULT PAGE
                // -------------------------------------

                window.location.href =
                    "analysis-result.html";

            }
            catch (error) {

                console.error(
                    "Prediction error:",
                    error
                );


                alert(
                    "Prediction failed: " +
                    error.message
                );


                analyzeBtn.disabled =
                    false;


                if (buttonText) {

                    buttonText.textContent =
                        "Analyze Now";

                }

            }

        }
    );

}

