// =====================================================
// PaddyAI - EXPERT PAGE
// Location + Dynamic Expert Data
// =====================================================

console.log("PaddyAI experts.js loaded");


// =====================================================
// CONFIG
// =====================================================

const EXPERT_API =
    ((window.location.origin && window.location.origin.startsWith("http")) ? window.location.origin : "http://127.0.0.1:5000") + "/experts";


// =====================================================
// DOM ELEMENTS
// =====================================================

let findExpertsBtn;
let locationStatus;
let expertList;
let expertCount;


// =====================================================
// INITIALIZE
// =====================================================

document.addEventListener("DOMContentLoaded", function () {

    console.log("Expert page initialized");

    findExpertsBtn =
        document.getElementById("findExpertsBtn");

    locationStatus =
        document.getElementById("locationStatus");

    expertList =
        document.getElementById("expertList");

    expertCount =
        document.getElementById("expertCount");


    console.log("Find button:", findExpertsBtn);
    console.log("Expert list:", expertList);


    // Check button
    if (!findExpertsBtn) {

        console.error(
            "findExpertsBtn not found in experts.html"
        );

        return;
    }


    // Attach click event
    findExpertsBtn.addEventListener(
        "click",
        findUserLocation
    );


    console.log(
        "Location button event attached"
    );


    // Load experts initially
    loadExperts();


    // Load previously saved location
    loadSavedLocation();

});


// =====================================================
// LOCATION
// =====================================================

function findUserLocation() {

    console.log(
        "Find Experts button clicked"
    );


    // Browser support
    if (!navigator.geolocation) {

        showLocationStatus(
            "Location is not supported by your browser.",
            "error"
        );

        return;
    }


    // Button loading
    findExpertsBtn.disabled = true;

    findExpertsBtn.textContent =
        "Finding...";


    showLocationStatus(
        "Getting your location...",
        ""
    );


    // Request location
    navigator.geolocation.getCurrentPosition(

        function (position) {

            console.log(
                "Location received:",
                position.coords.latitude,
                position.coords.longitude
            );


            const latitude =
                position.coords.latitude;

            const longitude =
                position.coords.longitude;


            // Save location
            localStorage.setItem(
                "paddyAI_latitude",
                latitude
            );

            localStorage.setItem(
                "paddyAI_longitude",
                longitude
            );

            localStorage.setItem(
                "paddyAI_locationAvailable",
                "true"
            );


            // Success
            showLocationStatus(
                "Location detected successfully.",
                "success"
            );


            findExpertsBtn.textContent =
                "Experts Found";

            findExpertsBtn.disabled =
                false;


            // Load experts
            loadExperts();

        },


        function (error) {

            console.error(
                "Geolocation error:",
                error
            );


            let message =
                "Unable to get your location.";


            if (error.code === 1) {

                message =
                    "Location permission was denied. Please allow location access in your browser.";

            }

            else if (error.code === 2) {

                message =
                    "Your location is currently unavailable.";

            }

            else if (error.code === 3) {

                message =
                    "Location request timed out. Please try again.";

            }


            showLocationStatus(
                message,
                "error"
            );


            findExpertsBtn.textContent =
                "Try Again";

            findExpertsBtn.disabled =
                false;

        },


        {
            enableHighAccuracy: true,
            timeout: 15000,
            maximumAge: 300000
        }

    );

}


// =====================================================
// LOCATION STATUS
// =====================================================

function showLocationStatus(
    message,
    type
) {

    if (!locationStatus) {
        return;
    }


    locationStatus.textContent =
        message;


    locationStatus.classList.remove(
        "success",
        "error"
    );


    if (type) {

        locationStatus.classList.add(
            type
        );

    }

}


// =====================================================
// LOAD EXPERTS FROM FLASK
// =====================================================

async function loadExperts() {

    console.log(
        "Loading experts from:",
        EXPERT_API
    );


    try {

        const response =
            await fetch(EXPERT_API);


        if (!response.ok) {

            throw new Error(
                "Server returned " +
                response.status
            );

        }


        const data =
            await response.json();


        console.log(
            "Expert API response:",
            data
        );


        if (!data.success) {

            throw new Error(
                data.error ||
                "Unable to load experts"
            );

        }


        const experts =
            data.experts || [];


        displayExperts(
            experts
        );

    }

    catch (error) {

        console.error(
            "Expert loading error:",
            error
        );


        if (expertCount) {

            expertCount.textContent =
                "Unable to load experts.";

        }

    }

}


// =====================================================
// DISPLAY EXPERTS
// =====================================================

function displayExperts(
    experts
) {

    if (!expertList) {

        console.error(
            "expertList not found"
        );

        return;
    }


    // Clear existing cards
    expertList.innerHTML = "";


    // Count
    if (expertCount) {

        expertCount.textContent =
            experts.length +
            " expert(s) found.";

    }


    // No experts
    if (experts.length === 0) {

        expertList.innerHTML = `
            <div class="expert-empty">
                No experts found for your location.
            </div>
        `;

        return;
    }


    // Create cards
    experts.forEach(
        function (expert) {

            const card =
                createExpertCard(
                    expert
                );


            expertList.appendChild(
                card
            );

        }
    );

}


// =====================================================
// CREATE EXPERT CARD
// =====================================================

function createExpertCard(
    expert
) {

    const card =
        document.createElement(
            "article"
        );


    card.className =
        "expert-card";


    const name =
        expert.kendra_name ||
        "Agriculture Expert";


    const mobile =
        expert.mobile_number ||
        "";


    const area =
        expert.area ||
        "";


    const district =
        expert.district ||
        "";


    const state =
        expert.state ||
        "";


    card.innerHTML = `

        <div class="expert-avatar">
            🌾
        </div>

        <div class="expert-info">

            <h3>
                ${escapeHTML(name)}
            </h3>

            <p class="expert-specialization">
                Agriculture Expert
            </p>

            <p class="expert-location">
                📍 ${escapeHTML(area)}, ${escapeHTML(district)}
            </p>

            <span class="expert-status available">
                ● Available
            </span>

        </div>

        <div class="expert-actions">

            <button
                type="button"
                class="contact-btn"
            >
                Contact
            </button>

        </div>

    `;


    // Contact button
    const contactBtn =
        card.querySelector(
            ".contact-btn"
        );


    if (contactBtn) {

        contactBtn.addEventListener(
            "click",
            function () {

                contactExpert(
                    mobile,
                    name
                );

            }
        );

    }


    return card;

}


// =====================================================
// WHATSAPP CONTACT
// =====================================================

// =====================================================
// CALL EXPERT
// =====================================================

function contactExpert(
    mobile,
    name
) {

    if (!mobile) {

        alert(
            "Mobile number is not available for this expert."
        );

        return;
    }


    console.log(
        "Calling:",
        name,
        mobile
    );


    // Remove spaces, +, -, brackets etc.
    const phone =
        mobile.replace(
            /[^0-9+]/g,
            ""
        );


    // Open phone dialer
    window.location.href =
        "tel:" + phone;

}


// =====================================================
// SAVED LOCATION
// =====================================================

function loadSavedLocation() {

    const latitude =
        localStorage.getItem(
            "paddyAI_latitude"
        );

    const longitude =
        localStorage.getItem(
            "paddyAI_longitude"
        );


    if (
        latitude &&
        longitude
    ) {

        console.log(
            "Saved location:",
            latitude,
            longitude
        );


        showLocationStatus(
            "Your location is already available.",
            "success"
        );

    }

}


// =====================================================
// HTML SECURITY
// =====================================================

function escapeHTML(
    value
) {

    return String(value)
        .replace(
            /&/g,
            "&amp;"
        )
        .replace(
            /</g,
            "&lt;"
        )
        .replace(
            />/g,
            "&gt;"
        )
        .replace(
            /"/g,
            "&quot;"
        )
        .replace(
            /'/g,
            "&#039;"
        );

}