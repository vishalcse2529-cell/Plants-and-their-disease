"""
Greenary AI - Plant Disease Detection, Treatment, and Prevention Backend.

Flask application integrated with the Google Gemini Vision API via the
official `google-genai` SDK. Accepts uploaded plant images, validates them,
and returns strictly structured JSON diagnosis and treatment guidance in
English or Tamil.
"""

from __future__ import annotations

import io
import json
import logging
import os
from typing import Literal

from dotenv import load_dotenv
from flask import Flask, jsonify, render_template, request
from google import genai
from google.genai import errors as genai_errors
from google.genai import types
from PIL import Image, ImageOps, UnidentifiedImageError
from pydantic import BaseModel, Field

# Load environment variables from a local .env file if present.
load_dotenv()

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger("greenary")

# ---------------------------------------------------------------------------
# Configuration
# ---------------------------------------------------------------------------
MAX_UPLOAD_BYTES = 10 * 1024 * 1024  # 10 MB limit
MAX_IMAGE_DIMENSION = 1600  # Resize oversized images for faster vision inference
ALLOWED_EXTENSIONS = {"png", "jpg", "jpeg", "webp", "gif", "bmp"}
DEFAULT_MODEL = os.environ.get("GEMINI_MODEL", "gemini-3.5-flash-lite").strip() or "gemini-3.5-flash-lite"

app = Flask(__name__)
app.config["MAX_CONTENT_LENGTH"] = MAX_UPLOAD_BYTES


# ---------------------------------------------------------------------------
# Structured Response Schema (Pydantic -> Gemini response_schema)
# ---------------------------------------------------------------------------
class ImmediateTreatment(BaseModel):
    organic: list[str] = Field(
        default_factory=list,
        description="Actionable organic or home remedies with concise preparation/application notes.",
    )
    chemical: list[str] = Field(
        default_factory=list,
        description=(
            "Recommended fungicides, bactericides, or pesticides with active ingredients "
            "and safe usage precautions (or empty list if healthy/not applicable)."
        ),
    )


class PlantAnalysis(BaseModel):
    is_plant: bool = Field(
        description="True if the image clearly depicts a plant leaf, stem, fruit, flower, or crop. False otherwise."
    )
    plant_name: str = Field(
        description="Common name (and scientific name in parentheses if identifiable) of the plant, or 'Not a plant'."
    )
    disease_name: str = Field(
        description="Specific disease/pest/deficiency name, or 'Healthy' if no disease is detected, or 'N/A' if not a plant."
    )
    confidence_level: Literal["High", "Medium", "Low"] = Field(
        description="Model confidence in the diagnosis: must be 'High', 'Medium', or 'Low'."
    )
    severity: Literal["None", "Mild", "Moderate", "Severe"] = Field(
        description="Estimated disease severity: 'None' (healthy or non-plant), 'Mild', 'Moderate', or 'Severe'."
    )
    overview: str = Field(
        description=(
            "Detailed explanation of the disease and visible symptoms in the image. "
            "If healthy, summarize the healthy traits observed. "
            "If not a plant, briefly explain what the image appears to show."
        )
    )
    causes: str = Field(
        description=(
            "Primary cause category (fungal, bacterial, viral, pest, environmental, or nutrient deficiency) "
            "and how it typically spreads or develops."
        )
    )
    immediate_treatment: ImmediateTreatment = Field(
        description="Immediate actionable treatment plan split into organic and chemical options."
    )
    future_prevention: list[str] = Field(
        default_factory=list,
        description=(
            "Long-term preventive practices covering watering, soil health, plant spacing, "
            "sunlight, sanitation, and crop rotation to prevent recurrence."
        ),
    )


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------
def get_api_key() -> str:
    """Read the Gemini API key safely from the environment."""
    key = os.environ.get("GEMINI_API_KEY", "").strip()
    if key == "your_gemini_api_key_here":
        return ""
    return key


def is_allowed_extension(filename: str) -> bool:
    """Check whether the uploaded filename has a permitted image extension."""
    if "." not in filename:
        return False
    ext = filename.rsplit(".", 1)[1].lower()
    return ext in ALLOWED_EXTENSIONS


def prepare_image_bytes(raw_bytes: bytes) -> tuple[bytes, str]:
    """
    Validate, orient, and optimize uploaded image bytes using Pillow.

    Returns (optimized_bytes, mime_type). Raises UnidentifiedImageError if the
    file is not a valid image.
    """
    with Image.open(io.BytesIO(raw_bytes)) as img:
        img.load()
        img = ImageOps.exif_transpose(img)

        # Convert palette/CMYK/RGBA images into RGB for consistent JPEG encoding.
        if img.mode in ("RGBA", "LA") or (img.mode == "P" and "transparency" in img.info):
            background = Image.new("RGB", img.size, (12, 24, 18))
            rgba = img.convert("RGBA")
            background.paste(rgba, mask=rgba.split()[-1])
            img = background
        elif img.mode != "RGB":
            img = img.convert("RGB")

        # Downscale very large photos while preserving aspect ratio.
        if max(img.size) > MAX_IMAGE_DIMENSION:
            img.thumbnail((MAX_IMAGE_DIMENSION, MAX_IMAGE_DIMENSION), Image.Resampling.LANCZOS)

        output = io.BytesIO()
        img.save(output, format="JPEG", quality=88, optimize=True)
        return output.getvalue(), "image/jpeg"


def build_prompt(language: str) -> str:
    """Construct the Gemini vision analysis prompt for English or Tamil."""
    if language == "ta":
        language_instruction = (
            "Write all descriptive text values in clear, natural Tamil (தமிழ்) suitable for "
            "farmers and home gardeners in Tamil Nadu and worldwide:\n"
            "- `plant_name` (you may include the botanical/English name in parentheses for clarity)\n"
            "- `disease_name` (use 'ஆரோக்கியமானது' if healthy)\n"
            "- `overview`\n"
            "- `causes`\n"
            "- `immediate_treatment.organic` items\n"
            "- `immediate_treatment.chemical` items (keep common chemical/active ingredient names recognizable alongside Tamil explanation)\n"
            "- `future_prevention` items\n"
            "IMPORTANT: Keep `confidence_level` strictly as one of: 'High', 'Medium', 'Low'. "
            "Keep `severity` strictly as one of: 'None', 'Mild', 'Moderate', 'Severe'. "
            "Keep `is_plant` strictly as a JSON boolean."
        )
    else:
        language_instruction = (
            "Write all descriptive text values in clear, accessible English suitable for "
            "both home gardeners and farmers:\n"
            "- If no disease is detected, set `disease_name` to 'Healthy' and `severity` to 'None'.\n"
            "- Keep `confidence_level` strictly as one of: 'High', 'Medium', 'Low'.\n"
            "- Keep `severity` strictly as one of: 'None', 'Mild', 'Moderate', 'Severe'.\n"
            "- Keep `is_plant` strictly as a JSON boolean."
        )

    return f"""You are Greenary AI, an expert plant pathologist, agronomist, and horticulturist.
Carefully inspect the uploaded image and diagnose the plant's health.

Instructions:
1. First determine whether the image actually shows a plant (leaf, stem, fruit, flower, root, seedling, or crop).
   - If it is NOT a plant (e.g., a person, car, food plate without plant crop context, blank wall, screenshot, pet, etc.), set `is_plant` to `false`, `plant_name` to 'Not a plant' (or Tamil equivalent), `disease_name` to 'N/A', `severity` to 'None', `overview` to a polite explanation of what the image appears to show, `causes` to empty string, `immediate_treatment` lists to empty arrays, and `future_prevention` to an empty array.
2. If it IS a plant:
   - Identify the plant species as accurately as possible.
   - Examine visible symptoms carefully (spots, lesions, discoloration, wilting, curling, powdery/downy coating, rust, mold, insect damage, nutrient chlorosis, necrotic margins, stem rot, fruit blemishes).
   - Distinguish between fungal, bacterial, viral, pest damage, nutrient deficiencies, and environmental stress.
   - If the plant appears healthy, set `disease_name` to 'Healthy' (or Tamil equivalent 'ஆரோக்கியமானது') and `severity` to 'None'. Still provide 3-5 helpful preventive care tips in `future_prevention`, 1-2 gentle wellness tips in `immediate_treatment.organic`, and leave `immediate_treatment.chemical` empty.
   - If a disease/pest/deficiency is present:
     - Provide 3-5 practical, specific organic/home remedies in `immediate_treatment.organic`.
     - Provide 2-4 effective chemical/commercial treatments (active ingredients, e.g., copper hydroxide, mancozeb, chlorothalonil, imidacloprid, etc.) WITH safe usage precautions (PPE, dilution/label guidance, pre-harvest interval, avoiding spraying during bloom/heat) in `immediate_treatment.chemical`.
     - Provide 4-6 actionable long-term preventive measures in `future_prevention` covering watering habits, soil health/drainage, plant spacing/airflow, sunlight, sanitation, and crop rotation.
3. Never invent fake certainty: if the photo is blurry, dark, or ambiguous, set `confidence_level` to 'Low' or 'Medium' and note that in `overview`.

Language Requirements:
{language_instruction}

Return strictly valid JSON matching the requested schema.
"""


def normalize_analysis_payload(data: dict) -> dict:
    """Guarantee all expected fields exist with valid types for the frontend."""
    is_plant = bool(data.get("is_plant", False))
    confidence = data.get("confidence_level", "Medium")
    if confidence not in ("High", "Medium", "Low"):
        confidence = "Medium"

    severity = data.get("severity", "None")
    if severity not in ("None", "Mild", "Moderate", "Severe"):
        severity = "None"

    treatment = data.get("immediate_treatment") or {}
    organic = treatment.get("organic") if isinstance(treatment, dict) else []
    chemical = treatment.get("chemical") if isinstance(treatment, dict) else []
    prevention = data.get("future_prevention") or []

    return {
        "is_plant": is_plant,
        "plant_name": str(data.get("plant_name") or ("Unknown Plant" if is_plant else "Not a plant")).strip(),
        "disease_name": str(data.get("disease_name") or ("Unknown" if is_plant else "N/A")).strip(),
        "confidence_level": confidence,
        "severity": "None" if not is_plant else severity,
        "overview": str(data.get("overview") or "").strip(),
        "causes": str(data.get("causes") or "").strip(),
        "immediate_treatment": {
            "organic": [str(item).strip() for item in organic if str(item).strip()] if isinstance(organic, list) else [],
            "chemical": [str(item).strip() for item in chemical if str(item).strip()] if isinstance(chemical, list) else [],
        },
        "future_prevention": [str(item).strip() for item in prevention if str(item).strip()]
        if isinstance(prevention, list)
        else [],
    }


def extract_json_dict(response: types.GenerateContentResponse) -> dict:
    """Extract a structured dict from a google-genai response."""
    parsed = getattr(response, "parsed", None)
    if parsed is not None:
        if isinstance(parsed, BaseModel):
            return parsed.model_dump()
        if isinstance(parsed, dict):
            return parsed

    raw_text = (getattr(response, "text", None) or "").strip()
    if not raw_text:
        raise ValueError("Empty response received from Gemini Vision API.")

    # Strip accidental markdown code fences if present.
    if raw_text.startswith("```"):
        lines = raw_text.splitlines()
        if lines and lines[0].startswith("```"):
            lines = lines[1:]
        if lines and lines[-1].strip().startswith("```"):
            lines = lines[:-1]
        raw_text = "\n".join(lines).strip()

    return json.loads(raw_text)


# ---------------------------------------------------------------------------
# Error Handlers
# ---------------------------------------------------------------------------
@app.errorhandler(413)
def handle_file_too_large(_err):
    return (
        jsonify(
            {
                "error": "The uploaded image is too large. Please upload an image under 10 MB.",
                "code": "FILE_TOO_LARGE",
            }
        ),
        413,
    )


# ---------------------------------------------------------------------------
# Routes
# ---------------------------------------------------------------------------
@app.route("/", methods=["GET"])
def index():
    """Serve the main Greenary AI web interface."""
    return render_template("index.html", api_key_configured=bool(get_api_key()))


@app.route("/api/health", methods=["GET"])
def health():
    """Report server status and whether GEMINI_API_KEY is configured."""
    return jsonify(
        {
            "status": "ok",
            "api_key_configured": bool(get_api_key()),
            "model": DEFAULT_MODEL,
        }
    )


@app.route("/api/analyze", methods=["POST"])
def analyze():
    """Analyze an uploaded plant image using Google Gemini Vision."""
    api_key = get_api_key()
    if not api_key:
        return (
            jsonify(
                {
                    "error": (
                        "GEMINI_API_KEY is not configured on the server. "
                        "Copy .env.example to .env, add your Gemini API key, and restart the server."
                    ),
                    "code": "MISSING_API_KEY",
                }
            ),
            503,
        )

    if "image" not in request.files:
        return jsonify({"error": "No image file was provided.", "code": "NO_FILE"}), 400

    uploaded = request.files["image"]
    if not uploaded or not uploaded.filename:
        return jsonify({"error": "Please select an image file to analyze.", "code": "NO_FILE"}), 400

    if not is_allowed_extension(uploaded.filename):
        return (
            jsonify(
                {
                    "error": "Unsupported file format. Please upload a JPG, PNG, WEBP, GIF, or BMP image.",
                    "code": "INVALID_IMAGE",
                }
            ),
            400,
        )

    language = request.form.get("language", "en").strip().lower()
    if language not in ("en", "ta"):
        language = "en"

    try:
        raw_bytes = uploaded.read()
        if not raw_bytes:
            return jsonify({"error": "The uploaded file is empty.", "code": "INVALID_IMAGE"}), 400
        if len(raw_bytes) > MAX_UPLOAD_BYTES:
            return (
                jsonify(
                    {
                        "error": "The uploaded image exceeds the 10 MB size limit.",
                        "code": "FILE_TOO_LARGE",
                    }
                ),
                413,
            )
        image_bytes, mime_type = prepare_image_bytes(raw_bytes)
    except (UnidentifiedImageError, OSError, ValueError):
        return (
            jsonify(
                {
                    "error": "The file could not be read as a valid image. Please try another photo.",
                    "code": "INVALID_IMAGE",
                }
            ),
            400,
        )

    prompt = build_prompt(language)

    try:
        client = genai.Client(api_key=api_key)
        response = client.models.generate_content(
            model=DEFAULT_MODEL,
            contents=[
                types.Part.from_bytes(data=image_bytes, mime_type=mime_type),
                prompt,
            ],
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
                response_schema=PlantAnalysis,
                temperature=0.2,
            ),
        )
        raw_result = extract_json_dict(response)
        result = normalize_analysis_payload(raw_result)
        return jsonify(result), 200

    except genai_errors.APIError as exc:
        logger.exception("Gemini API error during analysis")
        status_code = getattr(exc, "code", None) or 502
        message = str(getattr(exc, "message", "") or exc)
        lower_msg = message.lower()

        if status_code in (401, 403) or "api key" in lower_msg or "permission" in lower_msg:
            return (
                jsonify(
                    {
                        "error": "Authentication failed with the Gemini API. Please verify your GEMINI_API_KEY.",
                        "code": "AUTH_ERROR",
                    }
                ),
                401,
            )
        if status_code == 429 or "quota" in lower_msg or "rate" in lower_msg:
            return (
                jsonify(
                    {
                        "error": "Gemini API rate limit or quota reached. Please wait a moment and try again.",
                        "code": "RATE_LIMIT",
                    }
                ),
                429,
            )
        if status_code == 404 or "not found" in lower_msg or "no longer available" in lower_msg:
            return (
                jsonify(
                    {
                        "error": (
                            f"The configured Gemini model ({DEFAULT_MODEL}) is unavailable for this API key. "
                            "Set GEMINI_MODEL=gemini-3.5-flash-lite in .env and restart the server."
                        ),
                        "code": "MODEL_NOT_FOUND",
                    }
                ),
                404,
            )
        return (
            jsonify(
                {
                    "error": "The AI vision service could not process this image right now. Please try again.",
                    "code": "AI_SERVICE_ERROR",
                }
            ),
            502,
        )
    except (json.JSONDecodeError, ValueError):
        logger.exception("Failed to parse structured JSON from Gemini response")
        return (
            jsonify(
                {
                    "error": "Received an unexpected response format from the AI model. Please retry.",
                    "code": "PARSE_ERROR",
                }
            ),
            502,
        )
    except Exception:
        logger.exception("Unexpected error during plant analysis")
        return (
            jsonify(
                {
                    "error": "An unexpected server error occurred while analyzing the plant. Please try again.",
                    "code": "SERVER_ERROR",
                }
            ),
            500,
        )


if __name__ == "__main__":
    port = int(os.environ.get("PORT", "5000"))
    debug = os.environ.get("FLASK_DEBUG", "false").lower() in ("1", "true", "yes")
    app.run(host="0.0.0.0", port=port, debug=debug)
