"""
CivicEye CNN-Based AI Detection
Uses trained MobileNetV2 model (civic_cnn.h5)
Pipeline:
1. CNN (MobileNetV2) → PRIMARY
2. Text rules → FALLBACK
"""

import os
import numpy as np
from PIL import Image
import tensorflow as tf

# =========================
# SETTINGS
# =========================
MODEL_PATH = os.path.join(os.path.dirname(__file__), 
             "../trained_model/civic_cnn.h5")
IMG_SIZE   = (224, 224)
CONFIDENCE_THRESHOLD = 0.75

# Category order MUST match how your model was trained
# Check your training output: Classes found: {'electricity': 0, 'garbage': 1, 
#                              'other': 2, 'roads': 3, 'vandalism': 4, 'water': 5}
CATEGORIES = ["electricity", "garbage", "other", "roads", "vandalism", "water"]

# =========================
# LOAD MODEL ONCE
# =========================
print("Loading CivicEye CNN model...")
try:
    cnn_model = tf.keras.models.load_model(MODEL_PATH)
    print("CNN model loaded!")
except Exception as e:
    cnn_model = None
    print(f"Model load failed: {e}")

# =========================
# CNN DETECTION
# =========================
def detect_with_cnn(image_path):
    try:
        # Preprocess image exactly like training
        img = Image.open(image_path).convert("RGB")
        img = img.resize(IMG_SIZE)
        img_array = np.array(img) / 255.0          # normalize to [0,1]
        img_array = np.expand_dims(img_array, axis=0)  # add batch dimension

        # Run prediction
        predictions = cnn_model.predict(img_array, verbose=0)
        confidence  = float(np.max(predictions))
        class_index = int(np.argmax(predictions))
        category    = CATEGORIES[class_index]

        # If confidence is too low → flag for manual review
        if confidence < CONFIDENCE_THRESHOLD:
            return {
                "category":        category,
                "confidence":      round(confidence, 2),
                "reason":          "Low confidence — flagged for manual review",
                "summary":         f"Best guess: {category} but confidence too low",
                "source":          "cnn",
                "ai_ok":           False,
                "manual_override": False
            }

        return {
            "category":        category,
            "confidence":      round(confidence, 2),
            "reason":          f"CNN detected: {category}",
            "summary":         f"MobileNetV2 classified image as {category}",
            "source":          "cnn",
            "ai_ok":           True,
            "manual_override": False
        }

    except Exception as e:
        return {
            "ai_ok": False,
            "error": str(e)
        }

# =========================
# TEXT FALLBACK
# =========================
def detect_from_text(text):
    text = (text or "").lower()

    if "electric" in text or "pole" in text or "wire" in text:
        return "electricity"
    if "water" in text or "leak" in text or "pipe" in text or "flood" in text:
        return "water"
    if "garbage" in text or "trash" in text or "waste" in text:
        return "garbage"
    if "pothole" in text or "road" in text or "crack" in text:
        return "roads"
    if "graffiti" in text or "vandal" in text or "broken" in text:
        return "vandalism"

    return "other"

# =========================
# MAIN DETECTION PIPELINE
# =========================
def detect_category(
    title="",
    description="",
    image_path=None,
    user_override=None
):
    result = {
        "category":        "other",
        "confidence":      0.0,
        "reason":          "No valid input",
        "summary":         "",
        "source":          "none",
        "ai_ok":           False,
        "manual_override": False
    }

    combined_text = f"{title} {description}"

    # ======================
    # STEP 1 — CNN (PRIMARY)
    # ======================
    if image_path and os.path.exists(image_path) and cnn_model is not None:
        cnn_result = detect_with_cnn(image_path)

        if cnn_result.get("ai_ok"):
            result = cnn_result

        else:
            # CNN ran but confidence was too low → try text fallback
            print("CNN low confidence → using text fallback")
            text_cat = detect_from_text(combined_text)
            result = {
                "category":        text_cat,
                "confidence":      0.3,
                "reason":          "CNN low confidence + text fallback",
                "summary":         combined_text,
                "source":          "text",
                "ai_ok":           False,
                "manual_override": False
            }

    # ======================
    # STEP 2 — TEXT FALLBACK
    # (no image provided)
    # ======================
    elif combined_text.strip():
        print("No image → using text fallback")
        text_cat = detect_from_text(combined_text)
        result = {
            "category":        text_cat,
            "confidence":      0.3,
            "reason":          "Text fallback — no image provided",
            "summary":         combined_text,
            "source":          "text",
            "ai_ok":           False,
            "manual_override": False
        }

    # ======================
    # STEP 3 — MANUAL OVERRIDE
    # ======================
    if user_override and user_override in CATEGORIES:
        result["category"]        = user_override
        result["manual_override"] = True
        result["reason"]          = "User override applied"

    return result
