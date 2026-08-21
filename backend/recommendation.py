import json
import os


BASE_DIR = os.path.dirname(
    os.path.abspath(__file__)
)


DISEASE_FILE = os.path.join(
    BASE_DIR,
    "data",
    "disease_info.json"
)



def load_disease_data():

    with open(
        DISEASE_FILE,
        "r",
        encoding="utf-8"
    ) as file:

        return json.load(file)




def get_recommendation(class_name):

    diseases = load_disease_data()

    if not class_name:
        key = "normal"
    else:
        key = str(class_name).lower().strip().replace(" ", "_")

    alias_map = {
        "normal": "healthy",
        "blast": "leaf_blast"
    }
    key = alias_map.get(key, key)

    disease = diseases.get(key)

    if not disease:
        # Check partial match
        for d_key, d_val in diseases.items():
            if d_key in key or key in d_key:
                disease = d_val
                break

    if not disease:
        return {
            "name": class_name or "Unknown Condition",
            "cause": "Specific pathogen details unavailable.",
            "symptoms": ["Leaf spot or foliage discoloration"],
            "prevention": ["Maintain balanced fertilization", "Ensure proper field drainage"],
            "management": ["Consult a local agricultural extension expert"]
        }

    return disease