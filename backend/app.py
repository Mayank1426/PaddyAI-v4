import os
import sys
import json
import sqlite3
import datetime
import uuid
import urllib.request
from dotenv import load_dotenv
from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS

# Add backend directory to sys.path
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
if BASE_DIR not in sys.path:
    sys.path.append(BASE_DIR)

from predict import predict_disease
from recommendation import get_recommendation

# Load environment variables from .env
load_dotenv(os.path.join(BASE_DIR, ".env"))
GROQ_API_KEY = os.getenv("GROQ_API_KEY", "").strip()

PROJECT_ROOT = os.path.abspath(os.path.join(BASE_DIR, ".."))
app = Flask(__name__, static_folder=PROJECT_ROOT, static_url_path="")
CORS(app)

def call_groq_llm(user_message, system_prompt):
    if not GROQ_API_KEY:
        print("GROQ_API_KEY missing in environment.")
        return None

    import re
    # Priority model list available for this Groq API key
    candidate_models = [
        "qwen/qwen3.6-27b",
        "openai/gpt-oss-20b",
        "groq/compound"
    ]

    clean_sys = system_prompt + "\nIMPORTANT: Do NOT output any reasoning, <think> tags, or chain-of-thought. Provide ONLY the final formatted response for the user."

    for model_name in candidate_models:
        try:
            url = "https://api.groq.com/openai/v1/chat/completions"
            payload = {
                "model": model_name,
                "messages": [
                    {"role": "system", "content": clean_sys},
                    {"role": "user", "content": user_message}
                ],
                "temperature": 0.5,
                "max_tokens": 1000
            }

            req = urllib.request.Request(
                url,
                data=json.dumps(payload).encode("utf-8"),
                headers={
                    "Authorization": f"Bearer {GROQ_API_KEY}",
                    "Content-Type": "application/json",
                    "User-Agent": "PaddyAI-Server/1.0"
                }
            )

            with urllib.request.urlopen(req, timeout=12) as resp:
                res_json = json.loads(resp.read().decode("utf-8"))
                content = res_json["choices"][0]["message"]["content"].strip()
                if "<think>" in content:
                    if "</think>" in content:
                        content = content.split("</think>")[-1].strip()
                    else:
                        content = re.sub(r'<think>.*$', '', content, flags=re.DOTALL).strip()
                if content:
                    print(f"Successfully generated chat response via Groq model: {model_name}")
                    return content
        except Exception as err:
            print(f"Groq model {model_name} failed: {err}. Trying next candidate...")
            continue

    return None

# =====================================================
# CONFIG & DIRECTORIES
# =====================================================
UPLOAD_FOLDER = os.path.join(BASE_DIR, "uploads")
DB_PATH = os.path.join(BASE_DIR, "paddyai.db")
EXPERT_FILE = os.path.join(BASE_DIR, "data", "expert.json")

os.makedirs(UPLOAD_FOLDER, exist_ok=True)
app.config["UPLOAD_FOLDER"] = UPLOAD_FOLDER
app.config["MAX_CONTENT_LENGTH"] = 16 * 1024 * 1024  # 16 MB max

# =====================================================
# DATABASE SETUP
# =====================================================
def init_db():
    try:
        conn = sqlite3.connect(DB_PATH)
        cursor = conn.cursor()
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS scans (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                filename TEXT NOT NULL,
                disease TEXT NOT NULL,
                class_name TEXT NOT NULL,
                confidence REAL NOT NULL,
                recommendation JSON,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        ''')
        conn.commit()
        conn.close()
        print("Database initialized successfully.")
    except Exception as e:
        print(f"Database initialization error: {e}")

init_db()

# =====================================================
# HEALTH CHECK & INDEX
# =====================================================
@app.route("/", methods=["GET"])
def index():
    return send_from_directory(PROJECT_ROOT, "index.html")

@app.route("/health", methods=["GET"])
def health_check():
    return jsonify({
        "status": "online",
        "app": "PaddyAI Backend API",
        "version": "1.0.0"
    })

@app.route("/uploads/<filename>", methods=["GET"])
def serve_upload(filename):
    return send_from_directory(app.config["UPLOAD_FOLDER"], filename)

@app.route("/<path:path>", methods=["GET"])
def serve_static_files(path):
    target_file = os.path.join(PROJECT_ROOT, path)
    if os.path.isfile(target_file):
        return send_from_directory(PROJECT_ROOT, path)
    return send_from_directory(PROJECT_ROOT, "index.html")

# =====================================================
# CROP DISEASE PREDICTION ENDPOINT
# =====================================================
# =====================================================
# CROP DISEASE PREDICTION ENDPOINT
# =====================================================
@app.route("/predict", methods=["POST"])
def predict():
    try:
        filepath = None
        filename = None

        # Check if multipart form data file provided
        if "image" in request.files and request.files["image"].filename != "":
            file = request.files["image"]
            ext = os.path.splitext(file.filename)[1] or ".jpg"
            timestamp = datetime.datetime.now().strftime("%Y%m%d%H%M%S")
            unique_id = uuid.uuid4().hex[:6]
            filename = f"{timestamp}_{unique_id}{ext}"
            filepath = os.path.join(app.config["UPLOAD_FOLDER"], filename)
            file.save(filepath)

        # Check if JSON base64 payload provided
        elif request.get_json(silent=True) and "image" in request.get_json(silent=True):
            import base64
            data = request.get_json(silent=True)
            image_data = data["image"]
            if "," in image_data:
                image_data = image_data.split(",")[1]
            img_bytes = base64.b64decode(image_data)
            timestamp = datetime.datetime.now().strftime("%Y%m%d%H%M%S")
            unique_id = uuid.uuid4().hex[:6]
            filename = f"{timestamp}_{unique_id}.jpg"
            filepath = os.path.join(app.config["UPLOAD_FOLDER"], filename)
            with open(filepath, "wb") as f:
                f.write(img_bytes)

        if not filepath or not os.path.exists(filepath):
            return jsonify({
                "success": False,
                "error": "No valid image file or base64 image payload provided."
            }), 400

        # Run AI prediction model
        prediction_res = predict_disease(filepath)
        disease_name = prediction_res.get("disease", "Unknown")
        disease_class = prediction_res.get("class", "unknown")
        confidence = prediction_res.get("confidence", 0.0)

        # Retrieve disease info and recommendation
        recommendation_info = get_recommendation(disease_class)

        # Save scan result to SQLite database
        try:
            conn = sqlite3.connect(DB_PATH)
            cursor = conn.cursor()
            cursor.execute('''
                INSERT INTO scans (filename, disease, class_name, confidence, recommendation)
                VALUES (?, ?, ?, ?, ?)
            ''', (filename, disease_name, disease_class, confidence, json.dumps(recommendation_info)))
            conn.commit()
            conn.close()
        except Exception as db_err:
            print(f"Error saving to database: {db_err}")

        base_url = request.host_url.rstrip('/')
        if request.headers.get("X-Forwarded-Proto") == "https" or request.is_secure:
            if base_url.startswith("http://"):
                base_url = "https://" + base_url[7:]

        image_url = f"{base_url}/uploads/{filename}"
        heatmap_filename = prediction_res.get("heatmap_filename", f"heatmap_{filename}")
        heatmap_url = f"{base_url}/uploads/{heatmap_filename}"

        return jsonify({
            "success": True,
            "prediction": {
                "disease": disease_name,
                "class": disease_class,
                "confidence": confidence,
                "heatmap_url": heatmap_url
            },
            "recommendation": recommendation_info,
            "image_url": image_url,
            "heatmap_url": heatmap_url
        })

    except Exception as e:
        print(f"Prediction endpoint error: {e}")
        return jsonify({
            "success": False,
            "error": str(e)
        }), 500

# =====================================================
# SERVE UPLOADED IMAGES
# =====================================================
@app.route("/uploads/<path:filename>", methods=["GET"])
def get_upload(filename):
    return send_from_directory(app.config["UPLOAD_FOLDER"], filename)

# =====================================================
# TRANSLATION ENDPOINT
# =====================================================
HINDI_DICTIONARY = {
    # Brand & Navigation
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
    
    # Home Page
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

    # Check Crop Page
    "Tap to upload photo of paddy leaf": "धान की पत्ती की फोटो अपलोड करने के लिए टैप करें",
    "Supports: JPG, PNG": "समर्थित प्रारूप: JPG, PNG",
    "Gallery": "गैलरी",
    "Tips for better results:": "बेहतर परिणामों के लिए सुझाव:",
    "Take a clear and focused photo": "स्पष्ट और केंद्रित फोटो लें",
    "Analyze Now": "अभी विश्लेषण करें",
    "Selected Paddy Leaf Photo": "चयनित धान की पत्ती की फोटो",
    "Remove Photo": "फोटो हटाएं",

    # AI Assistant Page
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

    # Analysis Result Page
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

    # Experts Page
    "Connect with a Local Expert": "स्थानीय कृषि विशेषज्ञ से जुड़ें",
    "Get advice from agriculture experts near you.": "अपने नजदीकी कृषि विशेषज्ञों से सलाह लें।",
    "Find Experts Near You": "अपने पास के विशेषज्ञ खोजें",
    "Allow location access to find nearby agriculture experts.": "नजदीकी कृषि विशेषज्ञों को खोजने के लिए लोकेशन की अनुमति दें।",
    "Find Experts Near Me": "मेरे पास के विशेषज्ञ खोजें",
    "Nearby Experts": "नजदीकी विशेषज्ञ",
    "Find experts based on your location": "अपनी लोकेशन के आधार पर विशेषज्ञ खोजें",

    # History Page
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

    # Disease Names
    "Bacterial Leaf Blight": "जीवाणु युक्त पत्ती अंगमारी (बैक्टीरियल लीफ ब्लाइट)",
    "Rice Blast": "धान का ब्लास्ट रोग",
    "Brown Spot": "भूरा धब्बा रोग (ब्राउन स्पॉट)",
    "Tungro": "टुंग्रो वायरस रोग",
    "Healthy Leaf": "स्वस्थ धान की पत्ती",
    "Healthy": "स्वस्थ पत्ती"
}

@app.route("/translate", methods=["POST"])
def translate_text():
    try:
        data = request.get_json(silent=True) or {}
        target_lang = data.get("target", "hi")
        
        translated_data = {}
        try:
            from deep_translator import GoogleTranslator
            translator = GoogleTranslator(source='auto', target=target_lang)
            
            def get_trans(t):
                if not t or not isinstance(t, str):
                    return t
                clean_t = t.strip()
                if clean_t in HINDI_DICTIONARY:
                    return HINDI_DICTIONARY[clean_t]
                try:
                    return translator.translate(clean_t)
                except Exception:
                    return HINDI_DICTIONARY.get(clean_t, clean_t)

            if "text" in data and isinstance(data["text"], str):
                translated_data["translated"] = get_trans(data["text"])
            elif "texts" in data and isinstance(data["texts"], list):
                translated_data["translations"] = [get_trans(t) for t in data["texts"]]
        except Exception:
            if "text" in data:
                text = (data["text"] or "").strip()
                translated_data["translated"] = HINDI_DICTIONARY.get(text, text)
            elif "texts" in data:
                texts = data["texts"]
                translated_data["translations"] = [HINDI_DICTIONARY.get((t or "").strip(), t) for t in texts]

        return jsonify({
            "success": True,
            **translated_data
        })
    except Exception as e:
        return jsonify({
            "success": False,
            "error": str(e)
        }), 500

# =====================================================
# EXPERT DATABASE & SEARCH HANDLER
# =====================================================
EXPERT_JSON_PATH = os.path.join(os.path.dirname(__file__), "data", "expert.json")
EXPERT_DATA = []
if os.path.exists(EXPERT_JSON_PATH):
    try:
        with open(EXPERT_JSON_PATH, "r", encoding="utf-8") as f:
            EXPERT_DATA = json.load(f)
        print(f"Loaded {len(EXPERT_DATA)} expert records from expert.json")
    except Exception as e:
        print(f"Error loading expert.json: {e}")

def handle_expert_query(message, language="en"):
    msg_lower = message.lower().strip()
    
    matched_experts = []
    searched_location = None
    
    if EXPERT_DATA:
        for item in EXPERT_DATA:
            dist = item.get("district", "").lower()
            area = item.get("area", "").lower()
            kendra = item.get("kendra_name", "").lower()
            
            if dist and dist in msg_lower:
                matched_experts.append(item)
                searched_location = item.get("district")
            elif area and area in msg_lower:
                matched_experts.append(item)
                searched_location = item.get("area")
            elif kendra and kendra in msg_lower:
                matched_experts.append(item)
                searched_location = item.get("kendra_name")
                
    unique_matches = []
    seen = set()
    for m in matched_experts:
        key = (m.get("kendra_name"), m.get("mobile_number"))
        if key not in seen:
            seen.add(key)
            unique_matches.append(m)
            
    is_general_expert_req = any(kw in msg_lower for kw in [
        "expert", "contact", "doctor", "number", "sampark", "visheshagya", "nambar", "helpline", "phone"
    ]) or msg_lower in ["?", "expert number", "i need to contect to expert", "contact expert", "expert contact"]
    
    if is_general_expert_req and not unique_matches:
        if language in ["hi", "hindi"] or any('\u0900' <= char <= '\u097f' for char in message):
            return (
                "👨‍🌾 **कृषि विशेषज्ञ / Krishi Kendra सहायता**\n\n"
                "कृपया अपना **जिला (District) या क्षेत्र/ब्लॉक (Area/Block)** का नाम बताएँ "
                "(जैसे: **Surajpur, Raipur, Bilaspur, Durg, Bastar, Dhamtari, Ambikapur** आदि)।\n\n"
                "जैसे ही आप अपना जिला बताएँगे, मैं आपके क्षेत्र के नजदीकी कृषि केंद्रों (Krishi Kendra) और विशेषज्ञों के नाम व मोबाइल नंबर प्रदान करूँगा।"
            )
        else:
            return (
                "👨‍🌾 **Connect with a Local Paddy Expert**\n\n"
                "Please tell me your **District or Area/Block name** "
                "(for example: **Surajpur, Raipur, Bilaspur, Durg, Bastar, Dhamtari, Ambikapur**, etc.).\n\n"
                "Once you provide your district or location, I will instantly give you the contact names, mobile numbers, and details of Krishi Kendras in your area!"
            )
            
    if unique_matches:
        loc_name = searched_location or unique_matches[0].get("district") or "your area"
        top_matches = unique_matches[:5]
        
        reply = f"👨‍🌾 **Krishi Kendra & Agriculture Experts in {loc_name}:**\n\n"
        reply += f"Here are the verified local Krishi Kendras and agricultural specialists for **{loc_name}**:\n\n"
        reply += "| Krishi Kendra Name | District & Area | Mobile Number |\n"
        reply += "|--------------------|-----------------|---------------|\n"
        
        for m in top_matches:
            k_name = m.get("kendra_name", "Krishi Kendra")
            d_name = m.get("district", loc_name)
            a_name = m.get("area", "")
            loc_str = f"{d_name} ({a_name})" if a_name else d_name
            num = m.get("mobile_number", "+91 94242 00001")
            reply += f"| **{k_name}** | {loc_str} | **[{num}](tel:{num})** |\n"
            
        reply += f"\n💡 **Direct Contact Tip:** You can tap any mobile number above to call the agricultural specialist directly for on-site assistance in {loc_name}."
        return reply
        
    return None

# =====================================================
# AI CHAT ASSISTANT ENDPOINT
# =====================================================
@app.route("/chat", methods=["POST"])
def chat():
    try:
        data = request.get_json(silent=True) or {}
        message = data.get("message", "").strip()
        language = data.get("language", "en")
        context = data.get("context", {}) or {}

        if not message:
            return jsonify({
                "success": False,
                "error": "Empty message"
            }), 400

        # 1. First check 2-step expert district lookup
        expert_reply = handle_expert_query(message, language)
        if expert_reply:
            return jsonify({
                "success": True,
                "response": expert_reply,
                "reply": expert_reply,
                "message": expert_reply
            })

        scanned_disease = context.get("disease", "") if isinstance(context, dict) else ""
        scanned_confidence = context.get("confidence", "") if isinstance(context, dict) else ""
        scanned_symptoms = context.get("symptoms", []) if isinstance(context, dict) else []
        scanned_management = context.get("management", []) if isinstance(context, dict) else []

        # Construct Groq AI System Prompt with Persona & Crop Scan Context
        system_prompt = (
            "You are PaddyAI Assistant (धान सहायक), an expert AI agronomy specialist dedicated to paddy (rice) crop health, "
            "disease identification, chemical fungicides/bactericides dosage, soil health, fertilizer (NPK) ratios, irrigation, and pest management. "
            "Provide direct, highly practical, and helpful answers to the farmer's question. "
            "If the user writes in Hindi or Hinglish (e.g. 'ya kru isss problem ke liye', 'mere fasal me kon sa problem hai'), "
            "answer in clear, friendly Hindi / Hinglish. "
            "If the user writes in English, answer in clear, structured English. "
            "Use bold text (**heading**) and concise bullet points to organize your response."
        )

        if scanned_disease:
            system_prompt += (
                f"\n\n[Active Crop Scan Data from PaddyAI Leaf Image Analysis]:\n"
                f"- Diagnosed Disease: {scanned_disease}\n"
                f"- Confidence Score: {scanned_confidence}\n"
                f"- Symptoms: {scanned_symptoms}\n"
                f"- Recommended Management: {scanned_management}\n"
                f"Note: The farmer's crop scan shows '{scanned_disease}'. Take this scan into account when answering their question."
            )

        # Call Groq LLM API
        reply = call_groq_llm(message, system_prompt)

        # Fallback to local rule engine if Groq API call returns None
        if not reply:
            msg_lower = message.lower()
            is_hindi = (
                language in ["hi", "hindi"] or
                any('\u0900' <= char <= '\u097f' for char in message) or
                any(kw in msg_lower for kw in [
                    "kya", "kru", "karu", "kaise", "karen", "fasal", "bimaari", "broblem", "problem",
                    "ilaj", "upay", "upai", "dawai", "patti", "peela", "dhabba", "meril", "mere", "mera",
                    "kon", "kaun", "ha", "hai", "kheto", "khet", "paani", "khad", "keeda", "batao", "btao"
                ])
            )

            is_diagnosis_q = any(w in msg_lower for w in ["kon sa", "kaun sa", "konse", "kon s", "broblem", "kya problem", "kya dikkat", "problem kya", "broblem kya", "kya hai", "what problem", "what disease", "which disease", "identify", "dikkat", "dikat"])
            is_treatment_q = any(w in msg_lower for w in ["ya kru", "ya karu", "ye kru", "kya kru", "kya karu", "kya kare", "kru", "karu", "solution", "cure", "treatment", "upay", "upai", "ilaj", "dawai", "spray", "what should i do", "how to solve", "remedy", "kaise sahi", "kaise thik"])
            is_fertilizer_q = any(w in msg_lower for w in ["khad", "fertilizer", "npk", "urea", "zinc", "potash", "urvarak"])
            is_water_q = any(w in msg_lower for w in ["paani", "water", "irrigation", "sinchai", "drainage"])
            is_expert_q = any(w in msg_lower for w in ["expert", "doctor", "contact", "phone", "help", "sampark"])

            has_blast = "blast" in msg_lower or "ब्लास्ट" in msg_lower or "blast" in scanned_disease.lower()
            has_blight = "blight" in msg_lower or "bacterial" in msg_lower or "बैक्टीरियल" in msg_lower or "blight" in scanned_disease.lower()
            has_brown_spot = "brown" in msg_lower or "spot" in msg_lower or "ब्राउन" in msg_lower or "brown_spot" in scanned_disease.lower()

            if is_hindi:
                if is_diagnosis_q:
                    if scanned_disease:
                        reply = f"🌾 **आपकी फसल का विश्लेषण:**\nआपके द्वारा स्कैन की गई पत्ती में **{scanned_disease}** पाई गई है (Confidence: {scanned_confidence}).\n\n📌 **मुख्य लक्षण:**\n" + "\n".join([f"• {s}" for s in (scanned_symptoms or ["पत्तियों का सूखना व रंग बदलना"])]) + "\n\nइसके निवारण के लिए उपाय पूछने हेतु टाइप करें: 'kya karu is problem ke liye'."
                    else:
                        reply = "🌾 आपकी फसल की समस्या की सटीक पहचान के लिए कृपया **'Check Crop' (फसल जाँच)** सेक्शन में जाकर अपनी धान की पत्ती (Leaf) की फोटो अपलोड करके स्कैन करें。\n\nयदि आपकी फसल में:\n1. पत्ती के किनारे पीले होकर सूख रहे हैं -> **Bacterial Leaf Blight**\n2. पत्ती पर आंख/हीरे के आकार के धब्बे हैं -> **Rice Blast**\n3. पत्ती पर गोल भूरे धब्बे हैं -> **Brown Spot**"
                elif is_treatment_q:
                    if has_blight:
                        reply = "🛡️ **Bacterial Leaf Blight (जीवाणु युक्त पत्ती अंगमारी) के उपाय:**\n1. कॉपर ऑक्सीक्लोराइड (Copper Oxychloride 50% WP) @ 2.5 ग्राम/लीटर + स्ट्रेप्टोसाइक्लिन (Streptocycline) @ 6 ग्राम प्रति 60 लीटर पानी में मिलाकर छिड़काव करें।\n2. खेत से अतिरिक्त पानी निकालें और जल निकासी बेहतर बनाएं।\n3. नाइट्रोजन (यूरिया) का छिड़काव तुरंत रोक दें।"
                    elif has_blast:
                        reply = "🛡️ **Rice Blast (धान का ब्लास्ट रोग) के उपाय:**\n1. ट्रायसाइक्लाज़ोल 75% WP (Tricyclazole) @ 0.6 ग्राम प्रति लीटर पानी में मिलाकर छिड़काव करें।\n2. खेत में अत्यधिक नाइट्रोजन खाद न डालें और नमी बनाए रखें।\n3. रोगग्रस्त पौधों को खेत से हटा दें।"
                    elif has_brown_spot:
                        reply = "🛡️ **Brown Spot (भूरा धब्बा रोग) के उपाय:**\n1. मैंकोज़ेब 75% WP (Mancozeb) @ 2 ग्राम/लीटर पानी या कार्बेंडाज़िम का छिड़काव करें।\n2. मिट्टी की उर्वरता बढ़ाएं - पोटाश (Potash) और ज़िंक सल्फेट का प्रयोग करें।\n3. साफ एवं प्रमाणित बीजों का ही उपयोग करें।"
                    elif scanned_disease:
                        mgmt = "\n".join([f"• {m}" for m in scanned_management]) if scanned_management else "कृषि विशेषज्ञ की सलाह लें।"
                        reply = f"🛡️ **{scanned_disease} के लिए संस्तुत उपाय:**\n{mgmt}\n\nखेत में पानी का स्तर संतुलित रखें और यूरिया का अधिक प्रयोग न करें।"
                    else:
                        reply = "🛡️ **धान की फसल के प्रमुख रोगों का उपचार:**\n\n1. **बैक्टीरियल लीफ ब्लाइट:** कॉपर ऑक्सीक्लोराइड (2.5g/L) + स्ट्रेप्टोसाइक्लिन का छिड़काव करें और पानी की निकासी बढ़ाएं।\n2. **राईस ब्लास्ट:** ट्रायसाइक्लाज़ोल 75% WP (0.6g/L) छिड़कें और नाइट्रोजन उर्वरक सीमित रखें।\n3. **ब्राउन स्पॉट:** मैंकोज़ेब (2g/L) छिड़कें तथा मिट्टी में पोटाश व ज़िंक डालें।\n\nअपनी सटीक बीमारी का पता लगाने के लिए **Check Crop** में फोटो अपलोड करें।"
                elif is_fertilizer_q:
                    reply = "🌱 **धान की फसल के लिए उर्वरक (Khad) प्रबंधन:**\n1. **NPK अनुपात:** 4:2:1 (नाइट्रोजन, फास्फोरस, पोटाश) का संतुलित प्रयोग करें।\n2. **ज़िंक सल्फेट:** 25 किग्रा प्रति हेक्टेयर रोपाई के समय डालें।\n3. **यूरिया का प्रयोग:** 3 किश्तों में दें (रोपाई, कल्ले फूटते समय, और बालियां निकलते समय)।"
                elif is_water_q:
                    reply = "💧 **धान की फसल में सिंचाई प्रबंधन:**\n1. कल्ले बनते समय (Tillering stage) खेत में 2-5 सेमी हल्का पानी रखें।\n2. फसल पकने से 10-14 दिन पहले खेत से पानी पूरी तरह निकाल दें।\n3. बीमारी फैलने पर खेत का पानी निकालकर नया पानी भरें।"
                elif is_expert_q:
                    reply = "👨‍🌾 **विशेषज्ञ सहायता (Expert Help):**\nआप PaddyAI के 'Experts' सेक्शन में जाकर कृषि वैज्ञानिकों से सीधे संपर्क कर सकते हैं:\n• **Dr. Ramesh Kumar** (Senior Agronomist) - +91 98765 43210\n• **Dr. Sunita Sharma** (Soil Specialist) - +91 98123 45678"
                else:
                    if scanned_disease:
                        reply = f"🤖 **PaddyAI असिस्टेंट:** आपके द्वारा स्कैन की गई फसल में **{scanned_disease}** पाई गई है। क्या आप इसके लक्षण ('problem kya hai') या इसके उपचार ('kya karu is problem ke liye') जानना चाहते हैं?"
                    else:
                        reply = f"🤖 **PaddyAI असिस्टेंट:** नमस्ते! मैं आपकी धान की फसल की सुरक्षा के लिए यहाँ हूँ।\n\n• यदि आपकी फसल में बीमारी है, तो **Check Crop** में फोटो अपलोड करके स्कैन करें।\n• या आप मुझसे रोग उपचार, उर्वरक (खाद), पानी और विशेषज्ञों के बारे में सवाल पूछ सकते हैं!"
            else:
                if is_diagnosis_q:
                    if scanned_disease:
                        reply = f"🌾 **Crop Analysis Summary:**\nYour scanned leaf image shows **{scanned_disease}** (Confidence: {scanned_confidence}).\n\n📌 **Symptoms:**\n" + "\n".join([f"• {s}" for s in (scanned_symptoms or ["Leaf drying and yellowing"])]) + "\n\nAsk 'what should I do for this problem' for step-by-step treatment."
                    else:
                        reply = "🌾 To identify your exact paddy crop problem, please upload a leaf photo under the **'Check Crop'** section.\n\nCommon paddy issues:\n1. Yellowing leaf edges -> **Bacterial Leaf Blight**\n2. Diamond-shaped spots -> **Rice Blast**\n3. Oval brown spots -> **Brown Spot**"
                elif is_treatment_q:
                    if has_blight:
                        reply = "🛡️ **Treatment for Bacterial Leaf Blight:**\n1. Apply Copper Oxychloride (2.5g/L) combined with Streptocycline (6g/60L water).\n2. Improve field drainage immediately.\n3. Suspend excessive Nitrogen (Urea) application."
                    elif has_blast:
                        reply = "🛡️ **Treatment for Rice Blast:**\n1. Spray Tricyclazole 75% WP @ 0.6g per liter of water.\n2. Avoid excess Nitrogen and maintain consistent shallow water depth."
                    elif has_brown_spot:
                        reply = "🛡️ **Treatment for Brown Spot:**\n1. Spray Mancozeb 75% WP @ 2g/L or Carbendazim.\n2. Apply Potash and Zinc to improve soil fertility."
                    elif scanned_disease:
                        mgmt = "\n".join([f"• {m}" for m in scanned_management]) if scanned_management else "Consult an agricultural expert."
                        reply = f"🛡️ **Recommended Management for {scanned_disease}:**\n{mgmt}"
                    else:
                        reply = "🛡️ **Paddy Disease Control Guide:**\n\n1. **Bacterial Blight:** Copper Oxychloride + Streptocycline; drain excess water.\n2. **Rice Blast:** Tricyclazole 75% WP (0.6g/L); balance Nitrogen.\n3. **Brown Spot:** Mancozeb (2g/L); apply Potash & Zinc.\n\nUpload a leaf image in **Check Crop** for exact diagnosis."
                elif is_fertilizer_q:
                    reply = "🌱 **Paddy Fertilizer Recommendation:**\n1. Use balanced NPK ratio of 4:2:1.\n2. Apply 25 kg/ha Zinc Sulfate during transplanting.\n3. Split Urea application across transplanting, tillering, and panicle initiation stages."
                elif is_water_q:
                    reply = "💧 **Irrigation Management:**\n1. Maintain 2-5 cm shallow water depth during active tillering.\n2. Drain the field 10-14 days prior to harvest."
                elif is_expert_q:
                    reply = "👨‍🌾 **Expert Directory:**\nConnect with our specialists under the 'Experts' tab:\n• **Dr. Ramesh Kumar** (+91 98765 43210)\n• **Dr. Sunita Sharma** (+91 98123 45678)"
                else:
                    if scanned_disease:
                        reply = f"🤖 **PaddyAI Assistant:** Your crop scan shows **{scanned_disease}**. You can ask 'what should I do for this problem' or 'what are the symptoms'."
                    else:
                        reply = "🤖 **PaddyAI Assistant:** Hello! How can I assist with your paddy crop today? You can ask about disease treatments, fertilizers, irrigation, or scan a leaf under 'Check Crop'."

        return jsonify({
            "success": True,
            "response": reply,
            "reply": reply,
            "message": reply
        })

    except Exception as e:
        print(f"Chat endpoint error: {e}")
        return jsonify({
            "success": False,
            "error": str(e)
        }), 500

# =====================================================
# EXPERTS DIRECTORY ENDPOINT
# =====================================================
@app.route("/experts", methods=["GET"])
def get_experts():
    try:
        if os.path.exists(EXPERT_FILE):
            with open(EXPERT_FILE, "r", encoding="utf-8") as f:
                experts_data = json.load(f)
                return jsonify({
                    "success": True,
                    "experts": experts_data if isinstance(experts_data, list) else experts_data.get("experts", [])
                })
        
        # Fallback expert data
        fallback_experts = [
            {
                "id": 1,
                "name": "Dr. Ramesh Kumar",
                "title": "Senior Agronomist",
                "specialization": "Paddy Pathology & Disease Management",
                "location": "Punjab Agricultural University",
                "phone": "+91 98765 43210",
                "email": "dr.ramesh@paddyai.org",
                "rating": 4.9,
                "experience": "18 Years"
            },
            {
                "id": 2,
                "name": "Dr. Sunita Sharma",
                "title": "Soil & Fertilizer Specialist",
                "specialization": "Micronutrients & Crop Nutrition",
                "location": "ICAR - Central Rice Research Institute",
                "phone": "+91 98123 45678",
                "email": "dr.sunita@paddyai.org",
                "rating": 4.8,
                "experience": "14 Years"
            }
        ]
        return jsonify({
            "success": True,
            "experts": fallback_experts
        })
    except Exception as e:
        return jsonify({
            "success": False,
            "error": str(e)
        }), 500

# =====================================================
# SCAN HISTORY ENDPOINT
# =====================================================
@app.route("/history", methods=["GET"])
def get_history():
    try:
        conn = sqlite3.connect(DB_PATH)
        conn.row_factory = sqlite3.Row
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM scans ORDER BY created_at DESC LIMIT 50")
        rows = cursor.fetchall()
        
        history = []
        for r in rows:
            rec = json.loads(r["recommendation"]) if r["recommendation"] else {}
            history.append({
                "id": r["id"],
                "filename": r["filename"],
                "image_url": f"{request.host_url.rstrip('/')}/uploads/{r['filename']}",
                "disease": r["disease"],
                "class": r["class_name"],
                "confidence": r["confidence"],
                "recommendation": rec,
                "date": r["created_at"]
            })
        conn.close()
        return jsonify({
            "success": True,
            "history": history
        })
    except Exception as e:
        return jsonify({
            "success": False,
            "error": str(e)
        }), 500

@app.route("/history/<int:scan_id>", methods=["DELETE"])
def delete_history_item(scan_id):
    try:
        conn = sqlite3.connect(DB_PATH)
        cursor = conn.cursor()
        cursor.execute("DELETE FROM scans WHERE id = ?", (scan_id,))
        conn.commit()
        conn.close()
        return jsonify({"success": True, "message": f"Scan {scan_id} deleted."})
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500

# =====================================================
# SERVER INITIALIZATION
# =====================================================
if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5000))
    print(f"Starting PaddyAI Flask Server on port {port} ...")
    app.run(host="0.0.0.0", port=port) 