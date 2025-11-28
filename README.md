<div style="display: flex; align-items: center; gap: 20px; border: none;">
  <img src="frontend/public/tum_logo.png" alt="TUM Logo" width="120">
  <h1 style="margin: 0;">Gaze-Based LLM Hallucination Detection and Source Verification</h1>
</div>

## What is This App?

Innovative web application that uses eye-tracking technology combined with AI-powered fact-checking to automatically verify claims in text as you read them. Simply look at a sentence for 2 seconds, and the app will automatically verify the claim using Google's Gemini AI with real-time web search.

## Objectives

*   **Eye-Tracking Pipeline**: Build a pipeline that maps eye-tracking data (via Tobii Pro Fusion) to specific text spans in LLM output.
*   **Multimodal Detection**: Develop a multimodal hallucination detector that fuses gaze-based uncertainty (dwell time, regressions) and text-based fact verification.
*   **Real-Time Verification**: Integrate real-time source retrieval (via Google Gemini Search Grounding) and highlight potentially hallucinated spans in a web interface.
*   **User Evaluation**: Evaluate user trust and detection accuracy through small-scale user studies.

## Data Flow

1.  **Text Generation**: User requests text; Backend calls Gemini to generate a paragraph.
2.  **Gaze Tracking**: Tobii Pro Fusion captures gaze coordinates (120Hz); Backend streams data to Frontend via WebSocket.
3.  **Mapping & Heuristics**: Frontend maps gaze to text spans. If a user dwells on a span (>2s) or re-reads it, it triggers verification.
4.  **Verification**: Backend sends the span + context to Gemini with Google Search enabled.
5.  **Feedback**: Gemini returns a hallucination score and sources. Frontend updates the sentence color (Green = Confirmed, Red = Disputed).

## Project Timeline

| Week(s) | Phase                          | Key Activities                                                                                                                                                                                    | Milestones                                                     |
| ------- | ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| 1–2     | Kickoff & Exploration          | Review literature on eye‑tracking and uncertainty detection; choose eye‑tracking SDK (Tobii Pro SDK); plan text‑gaze mapping approach                                                             | Eye‑tracking system selection and prototype mapping plan       |
| 3–5     | Signal Processing & Pilot Data | Collect pilot gaze data with sample LLM text; extract gaze features (fixations, regressions, dwell times); map gaze signals to text spans                                                         | Pilot dataset with mapped gaze signals                         |
| 6–8     | Uncertainty Highlighting       | Develop logic to detect possible uncertainty from gaze data (long fixations, regressions, rereading); integrate highlighting in the text display; trigger retrieval queries for highlighted spans | Working uncertainty highlighting system with retrieval trigger |
| 9–10    | Integration & UX Prototype     | Build front‑end UI for highlighted text and source display; ensure low latency for real‑time interaction; refine interface                                                                        | Browser‑based working prototype                                |
| 11-13   | Testing & Ethics               | Conduct pilot user studies to gather feedback on highlighting accuracy and usefulness; ensure GDPR compliance for eye‑tracking data                                                               | User‑tested, privacy‑compliant prototype                       |
| 14      | Final Presentation             | Prepare final demo, GitHub repo, project documentation, and video presentation                                                                                                                    | Submission and live demonstration                              |

## Setup

### 1. Backend

The backend is a Python FastAPI service that handles eye tracking and Gemini integration.

1.  Navigate to the backend directory:
    ```bash
    cd backend
    ```

2.  Create a virtual environment and activate it:
    
    **Python 3.10 is required** for the Tobii Pro SDK to work.

    ```bash
    python3.10 -m venv venv
    source venv/bin/activate
    ```

3.  Install dependencies:
    > **Note:** The Tobii Pro SDK (`tobii_research`) is included in the dependencies and will be installed automatically.
    ```bash
    pip install -e .
    ```

4.  Set up your environment variables.
    Create a `.env` file in `backend/` and add your API key:
    ```bash
    GEMINI_API_KEY="your_api_key_here"
    ```

5.  Run the server:
    ```bash
    ./venv/bin/python3.10 app/main.py
    ```
    The server will start at `http://0.0.0.0:8002`.

### 2. Frontend

The frontend is a React + Vite application.

1.  Navigate to the frontend directory:
    ```bash
    cd frontend
    ```

2.  Install dependencies:
    ```bash
    npm install
    ```

3.  Run the development server:
    ```bash
    npm run dev
    ```
    The app will be available at `http://localhost:5173`.

## Usage Guide

1.  **Open the App**: Go to `http://localhost:5173` in your browser.
2.  **Generate Text**: Click the "Generate Text" button. The system will call Gemini to generate a sample paragraph.
3.  **Start Tracking**:
    *   If you have a Tobii Pro Fusion connected, ensure it's plugged in via USB.
    *   Click "Start Tracking".
 
4.  **Read the Text**:
    *   Looking at a sentence for 2 seconds triggers verification.
5.  **Verify**:
    *   The system uses **Google Search Grounding** to verify the statement against real-world sources.
    *   **Green**: Confirmed by sources.
    *   **Red**: Disputed/High hallucination score.
    *   **Grey**: Not yet verified.
    *   The right sidebar will show a "Hallucination Score" and a verdict (Supported/Contradicted) along with the actual sources used for grounding.

## Project Structure

-   `backend/`: FastAPI server
    -   `app/services/tobii_service.py`: Handles Tobii SDK interaction.
    -   `app/services/gemini_service.py`: Handles LLM generation and verification.
-   `frontend/`: React application
    -   `src/components/`: UI components (TextDisplay, EvidencePanel).
    -   `src/lib/gazeClient.ts`: WebSocket client for gaze data.


