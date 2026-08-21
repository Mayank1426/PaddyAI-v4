import os
from predict import predict_disease

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
IMAGE_PATH = os.path.join(BASE_DIR, "test_leaf.jpg")


result = predict_disease(
    IMAGE_PATH
)


print("\n====================")
print("Prediction Result")
print("====================")

print(result)