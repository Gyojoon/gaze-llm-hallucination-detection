import os
from pathlib import Path

# Gemini Configuration
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")
GEMINI_MODEL_NAME = "gemini-2.5-flash"
VERIFICATION_SOURCE_COUNT = 3
VERIFICATION_DWELL_TIME_MS = 2000

# Basic API key used to protect PII-bearing endpoints (optional for local dev)
PII_API_KEY = os.getenv("PII_API_KEY")

# Database Configuration
DATABASE_DIR = Path(__file__).parent.parent.parent / "data"
DATABASE_DIR.mkdir(exist_ok=True)
DATABASE_URL = os.getenv("DATABASE_URL", f"sqlite:///{DATABASE_DIR}/gaze_data.db")

# Consent Database Configuration (separate for data privacy)
# Must be set in .env - no default provided for security
CONSENT_DATABASE_URL = os.getenv("CONSENT_DATABASE_URL")
if not CONSENT_DATABASE_URL:
    raise ValueError("CONSENT_DATABASE_URL must be set in .env file for consent data storage")

# Tobii Pro SDK License Configuration
TOBII_LICENSE_KEY = os.getenv("TOBII_LICENSE_KEY")

# Mocking the LLM Response: using a hardcoded text instead of actual LLM call
MOCK_LLM_RESPONSE = False

# Hardcoded text for testing
SAMPLE_TEXT = "The Eiffel Tower is one of the most iconic landmarks in the world. Located in Paris, France, it was completed in 1889 as the entrance arch to the 1889 World's Fair. The tower is made entirely of stainless steel, which gives it its unique shine. Standing at 500 meters tall, it offers breathtaking views of the city. Millions of visitors from around the globe come to see the Eiffel Tower each year, making it a symbol of France's cultural heritage."


VERIFICATION_PROMPT_TEMPLATE = """
You are a fact-checking assistant. 
Context: "{context}"
Statement to verify: "{span_text}"

Step 1: Use Google Search to find {source_count} distinct reputable sources that either confirm or dispute the statement.
Step 2: Analyze the search results to determine if the statement is supported, contradicted, or unclear.

Format your response as a JSON object with the following structure:
{{
    "verdict": "Supported" | "Contradicted" | "Unclear",
    "explanation": "Short one-sentence explanation of why the statement is supported, contradicted, or unclear.",
    "sources": [
        {{
            "title": "Source Title",
            "url": "https://source.url",
            "snippet": "Relevant quote or summary...",
            "score": 0.9
        }}
    ]
}}
"""
