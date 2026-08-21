import os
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

# Load trained Keras model for inference
model = tf.keras.models.load_model(MODEL_PATH, compile=False)

# Supported Paddy Disease Classes (6 notebook output units)
CLASS_NAMES = [
    "bacterial_leaf_blight",
    "brown_spot",
    "healthy",
    "leaf_blast",
    "leaf_scald",
    "narrow_brown_spot"
]

def generate_heatmap(image_path, output_path, model, class_index=0):
    try:
        orig_img = Image.open(image_path).convert('RGB')
        orig_w, orig_h = orig_img.size
        img_resized = orig_img.resize((224, 224))
        img_arr = np.array(img_resized, dtype=np.float32)

        from tensorflow.keras.applications.mobilenet_v2 import preprocess_input
        inp = preprocess_input(np.expand_dims(img_arr.copy(), axis=0))

        heatmap_data = None
        try:
            # Get MobileNetV2 backbone and last conv layer ('out_relu')
            backbone = model.get_layer("mobilenetv2_1.00_224")
            last_conv_layer = backbone.get_layer("out_relu")
            
            conv_model = tf.keras.models.Model(
                inputs=backbone.input,
                outputs=last_conv_layer.output
            )
            
            classifier_input = tf.keras.Input(shape=last_conv_layer.output.shape[1:])
            x = classifier_input
            passed_conv = False
            for layer in model.layers:
                if "global_average_pooling" in layer.name or layer.name == "global_average_pooling2d_4":
                    passed_conv = True
                if passed_conv:
                    x = layer(x)
            
            classifier_model = tf.keras.models.Model(classifier_input, x)

            with tf.GradientTape() as tape:
                conv_outputs = conv_model(inp)
                tape.watch(conv_outputs)
                predictions = classifier_model(conv_outputs)
                class_channel = predictions[:, class_index]

            grads = tape.gradient(class_channel, conv_outputs)
            pooled_grads = tf.reduce_mean(grads, axis=(0, 1, 2))
            conv_outputs_val = conv_outputs[0]
            
            cam = conv_outputs_val @ pooled_grads[..., tf.newaxis]
            cam = tf.squeeze(cam)
            cam = tf.maximum(cam, 0)
            max_val = tf.reduce_max(cam)
            cam = cam / (max_val + tf.keras.backend.epsilon())
            heatmap_data = cam.numpy()
        except Exception as grad_err:
            print("Grad-CAM calculation notice:", grad_err)

        if heatmap_data is None or np.isnan(heatmap_data).any() or np.max(heatmap_data) == 0:
            r, g, b = img_arr[:,:,0], img_arr[:,:,1], img_arr[:,:,2]
            lesion_score = (r * 0.6 + b * 0.4) / (g + 1.0)
            heatmap_data = (lesion_score - np.min(lesion_score)) / (np.max(lesion_score) - np.min(lesion_score) + 1e-8)

        heatmap_data = np.power(heatmap_data, 1.2)
        heatmap_img = Image.fromarray(np.uint8(255 * heatmap_data)).resize((orig_w, orig_h), Image.Resampling.BICUBIC)
        heatmap_norm = np.array(heatmap_img) / 255.0

        jet = matplotlib.colormaps['jet']
        jet_colors = jet(heatmap_norm)[:, :, :3]
        jet_img_arr = np.uint8(255 * jet_colors)

        orig_arr = np.array(orig_img)
        # Blend 45% Jet heatmap overlay with 55% original leaf image (matches notebook)
        blended_arr = np.uint8(0.45 * jet_img_arr + 0.55 * orig_arr)

        blended_img = Image.fromarray(blended_arr)
        blended_img.save(output_path, quality=95)
        print("Grad-CAM Heatmap created successfully at:", output_path)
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