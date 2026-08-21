import numpy as np

from tensorflow.keras.preprocessing import image
from tensorflow.keras.applications.mobilenet_v2 import preprocess_input


# =====================================================
# IMAGE SIZE
# SAME AS TRAINING
# =====================================================

IMG_SIZE = 224


# =====================================================
# LOAD AND PREPROCESS IMAGE
# =====================================================

def preprocess_image(image_path):

    img = image.load_img(
        image_path,
        target_size=(
            IMG_SIZE,
            IMG_SIZE
        )
    )


    img_array = image.img_to_array(
        img
    )


    # (224,224,3)
    # becomes
    # (1,224,224,3)

    img_array = np.expand_dims(
        img_array,
        axis=0
    )


    # SAME preprocessing as training

    img_array = preprocess_input(
        img_array
    )


    return img_array