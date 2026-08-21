import os
import requests


url = "http://127.0.0.1:5000/predict"


image_path = os.path.join(
    os.path.dirname(__file__),
    "test_leaf.jpg"
)


print("Using image:", image_path)


with open(image_path, "rb") as image:

    response = requests.post(
        url,
        files={
            "image": image
        }
    )


print(response.status_code)
print(response.json())