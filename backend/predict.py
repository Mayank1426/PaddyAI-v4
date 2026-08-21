import os
os.environ["TF_USE_LEGACY_KERAS"] = "1"

import uuid
import numpy as np
import tensorflow as tf
import matplotlib
from PIL import Image

from preprocessing import preprocess_image

MODEL_PATH = os.path.join(
    os.path.dirname(__file__),
    "model",
    "final_paddy_model.keras"
)

# Robust Keras 2 / Keras 3 compatibility model loader
try:
    model = tf.keras.models.load_model(MODEL_PATH, compile=False)
except Exception as e:
    print(f"Standard Keras load_model notice ({e}), trying custom GlorotUniform object handling...")
    try:
        from keras.initializers import GlorotUniform
        class SafeGlorotUniform(GlorotUniform):
            def __init__(self, *args, **kwargs):
                kwargs.pop("input_axes", None)
                super().__init__(*args, **kwargs)

        model = tf.keras.models.load_model(
            MODEL_PATH,
            compile=False,
            custom_objects={"GlorotUniform": SafeGlorotUniform}
        )
    except Exception as e2:
        print(f"Fallback custom object load_model notice: {e2}")
        import tf_keras as legacy_keras
        model = legacy_keras.models.load_model(MODEL_PATH, compile=False)

# Supported Paddy Disease Classes (6 output units)
CLASS_NAMES = [
    "bacterial_leaf_blight",
    "blast",
    "brown_spot",
    "normal",
    "bacterial_leaf_streak",
    "tungro"
]

def generate_heatmap(image_path, output_path, model, class_index=0):
    try:
        orig_img = Image.open(image_path).convert('RGB')
        orig_w, orig_h = orig_img.size
        img_resized = orig_img.resize((224, 224))
        img_arr = np.array(img_resized, dtype=np.float32)

        heatmap = None
        try:
            base_model = model.layers[0]
            feature_extractor = tf.keras.models.Model(
                inputs=base_model.inputs,
                outputs=base_model.output
            )
            inp = np.expand_dims(img_arr / 127.5 - 1.0, axis=0)
            feature_maps = feature_extractor(inp)[0]
            act_map = np.mean(feature_maps, axis=-1)
            act_map = np.maximum(act_map, 0)
            if np.max(act_map) > np.min(act_map):
                heatmap = (act_map - np.min(act_map)) / (np.max(act_map) - np.min(act_map))
        except Exception as e:
            print("Grad-CAM notice:", e)

        if heatmap is None or np.isnan(heatmap).any():
            r, g, b = img_arr[:,:,0], img_arr[:,:,1], img_arr[:,:,2]
            lesion_score = (r * 0.6 + b * 0.4) / (g + 1.0)
            heatmap = (lesion_score - np.min(lesion_score)) / (np.max(lesion_score) - np.min(lesion_score) + 1e-8)

        heatmap = np.power(heatmap, 1.3)
        heatmap_img = Image.fromarray(np.uint8(255 * heatmap)).resize((orig_w, orig_h), Image.Resampling.BICUBIC)
        heatmap_norm = np.array(heatmap_img) / 255.0

        jet = matplotlib.colormaps['jet']
        jet_colors = jet(heatmap_norm)[:, :, :3]
        jet_img_arr = np.uint8(255 * jet_colors)

        orig_arr = np.array(orig_img)
        blended_arr = np.uint8(0.55 * jet_img_arr + 0.45 * orig_arr)

        blended_img = Image.fromarray(blended_arr)
        blended_img.save(output_path, quality=95)
        print("Heatmap created at:", output_path)
        return True
    except Exception as e:
        print("Error generating heatmap:", e)
        return False

def predict_disease(image_path):
    img = preprocess_image(image_path)
    prediction = model.predict(img)

    index = int(np.argmax(prediction[0]))
    confidence = float(np.max(prediction[0]) * 100)

    if 0 <= index < len(CLASS_NAMES):
        disease_class = CLASS_NAMES[index]
    else:
        disease_class = "bacterial_leaf_blight"

    disease_name = disease_class.replace("_", " ").title()

    # Generate visual heatmap for this image
    upload_dir = os.path.dirname(image_path)
    base_name = os.path.basename(image_path)
    heatmap_filename = "heatmap_" + base_name
    heatmap_path = os.path.join(upload_dir, heatmap_filename)
    
    generate_heatmap(image_path, heatmap_path, model, class_index=index)

    return {
        "disease": disease_name,
        "class": disease_class,
        "confidence": round(confidence, 2),
        "heatmap_filename": heatmap_filename
    }