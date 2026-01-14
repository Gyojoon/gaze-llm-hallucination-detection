<div style="display: flex; align-items: center; gap: 20px; border: none;">
  <img src="frontend/public/tum_logo.png" alt="TUM Logo" width="120">
  <h1 style="margin: 0;">Gaze-Based LLM Hallucination Detection and Source Verification</h1>
</div>

## What is This App?

An innovative web application that uses eye-tracking technology combined with AI-powered fact-checking to automatically verify claims in text as you read them. Simply look at a sentence for 2 seconds, and the app will automatically verify the claim using Google's Gemini AI with real-time web search.

**Key Features:**
- 🎯 **Real-time Eye Tracking**: Integration with Tobii Pro eye trackers (120Hz gaze data)
- 🔍 **Automatic Fact Verification**: AI-powered verification using Google Gemini with search grounding
- ⚡ **Live Connection Validation**: Verifies eye tracker hardware before starting tracking sessions
- 📊 **Visual Feedback**: Color-coded text highlighting based on verification results
- 🌐 **Source Citations**: Displays retrieved sources with relevance scores
- 💡 **Smart Dwell Detection**: Triggers verification after 2 seconds of focused reading

## Objectives

*   **Eye-Tracking Pipeline**: Build a pipeline that maps eye-tracking data (via Tobii Pro Fusion) to specific text spans in LLM output.
*   **Multimodal Detection**: Develop a multimodal hallucination detector that fuses gaze-based uncertainty (dwell time, regressions) and text-based fact verification.
*   **Real-Time Verification**: Integrate real-time source retrieval (via Google Gemini Search Grounding) and highlight potentially hallucinated spans in a web interface.
*   **User Evaluation**: Evaluate user trust and detection accuracy through small-scale user studies.

## Data Flow

1.  **Text Generation**: User selects a topic and clicks "Generate Text"; Backend calls Gemini AI to generate a paragraph on the selected topic.
2.  **Eye Tracker Validation**: When user clicks "Start Tracking", the system checks if a Tobii eye tracker is physically connected.
3.  **Gaze Tracking**: Tobii Pro Fusion (or compatible device) captures gaze coordinates at 120Hz; Backend streams data to Frontend via WebSocket (`/ws/gaze`).
4.  **Coordinate Mapping**: Frontend converts screen coordinates to viewport coordinates and maps gaze to specific text spans.
5.  **Dwell Detection**: If a user dwells on a span for >2 seconds (configurable), it triggers automatic verification.
6.  **Verification**: Backend sends the span text + full context to Gemini with Google Search grounding enabled.
7.  **Results Display**: Gemini returns verdict (Supported/Contradicted/Unclear), explanation, and retrieved sources. Frontend updates the UI with color-coded highlighting and displays source citations in the sidebar.

## Architecture

### Backend (FastAPI + Python 3.10)
- **FastAPI Server**: REST API and WebSocket endpoints
- **Tobii Service**: Eye tracker integration and gaze data streaming
- **Gemini Service**: Text generation and fact verification with search grounding
- **Configuration**: Environment-based settings (API keys, dwell times, etc.)

### Frontend (React + TypeScript + Vite)
- **React Components**: Modular UI with TextDisplay, EvidencePanel, Header, and GazeCursor
- **WebSocket Client**: Real-time gaze data streaming
- **State Management**: React hooks for tracking state, verification results, and UI updates
- **Styling**: Tailwind CSS for modern, responsive design

### API Endpoints
- `GET /api/health` - Health check
- `POST /api/generate_text` - Generate text from Gemini
- `POST /api/verify_span` - Verify a text span with sources
- `GET /api/eye_tracker_status` - Check eye tracker connection status
- `GET /api/config` - Get frontend configuration
- `WebSocket /ws/gaze` - Real-time gaze data stream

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

**Requirements:**
- Python 3.10 (required for Tobii Pro SDK compatibility)
- Tobii Pro eye tracker (optional - system will validate connection)
- Google Gemini API key

**Setup Steps:**

1.  Navigate to the backend directory:
    ```bash
    cd backend
    ```

2.  Create a virtual environment and activate it:
    
    ```bash
    # Windows (PowerShell)
    python -m venv venv
    .\venv\Scripts\Activate.ps1
    
    # macOS/Linux
    python3.10 -m venv venv
    source venv/bin/activate
    ```

3.  Install dependencies:
    ```bash
    pip install -e .
    ```
    > **Note:** The Tobii Pro SDK (`tobii_research`) is included in the dependencies and will be installed automatically.

4.  Set up Supabase database:
    
    a. Create a Supabase project at [supabase.com](https://supabase.com)
    
    b. Reset your database password in Supabase Dashboard → Settings → Database
    
    c. Get your connection string from Supabase Dashboard → Settings → Database → Connection String
       - Use the **Session Pooler** connection string (IPv4 compatible)
       - Format: `postgresql://postgres.[PROJECT_ID]:[PASSWORD]@aws-[REGION].pooler.supabase.com:5432/postgres`
    
5.  Set up environment variables:
    
    Create a `.env` file in the `backend/` directory:
    ```bash
    # Database Configuration (Supabase)
    DATABASE_URL=postgresql://postgres.[PROJECT_ID]:[PASSWORD]@aws-[REGION].pooler.supabase.com:5432/postgres
    
    # Gemini API Configuration
    GEMINI_API_KEY=your_gemini_api_key_here
    ```
    
    Get your Gemini API key from [Google AI Studio](https://aistudio.google.com/app/apikey).
    
    ⚠️ **Important**: Never commit the `.env` file to version control. It's already in `.gitignore`.

6.  Create database tables:
    
    Run the database initialization script to create all required tables in Supabase:
    ```bash
    python -c "from app.database.database import Database; Database().create_all_tables()"
    ```
    
    This creates 12 tables: sessions, gaze_events, fixations, saccades, trial_gaze_data, trial_quality_metrics, gaze_metrics, user_gaze_data, questionnaire_responses, text_generations, user_interactions, verifications.

7.  Run the server:
    ```bash
    python app/main.py
    ```
    The server will start at `http://localhost:8002`.

**Configuration Options** (in `backend/app/config/settings.py`):
- `GEMINI_MODEL_NAME`: AI model to use (default: `gemini-2.5-flash`)
- `VERIFICATION_DWELL_TIME_MS`: Dwell time before verification (default: `2000` ms)
- `VERIFICATION_SOURCE_COUNT`: Number of sources to retrieve (default: `3`)
- `MOCK_LLM_RESPONSE`: Use sample text instead of API calls (default: `False`)

### 2. Frontend

The frontend is a React + TypeScript application built with Vite.

**Requirements:**
- Node.js (v16 or higher)
- npm or yarn

**Setup Steps:**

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

**Available Scripts:**
- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run lint` - Run ESLint
- `npm run preview` - Preview production build

**Technology Stack:**
- React 18 with TypeScript
- Vite for fast development and building
- Tailwind CSS for styling
- Axios for HTTP requests
- Lucide React for icons
- WebSocket for real-time gaze data

## Usage Guide

1.  **Open the App**: Go to `http://localhost:5173` in your browser.

2.  **Select a Topic**: Choose from predefined topics in the dropdown menu:
    - Science and Technology
    - Health and Wellness
    - Social and Community Issues
    - History and Culture
    - Personal Development and Relationships

3.  **Generate Text**: Click the "Generate Text" button. The system will call Gemini AI to generate a sample paragraph on the selected topic.

4.  **Start Eye Tracking**:
    - Click the "Start Tracking" button.
    - **With Eye Tracker**: If you have a Tobii Pro eye tracker connected via USB, the system will validate the connection and show "Eye Tracker Connected" (green badge).
    - **Without Eye Tracker**: If no eye tracker is detected, you'll see an alert message and a warning badge will appear.
    - The system performs real-time validation to ensure hardware is properly connected.

5.  **Read and Verify**:
    - Look at any sentence for 2 seconds to trigger automatic verification.
    - The gaze cursor will follow your eye movements (when tracking is active).
    - After the dwell time threshold, the system will:
      - Send the sentence to Gemini for fact-checking
      - Search the web for supporting or contradicting sources
      - Update the UI with verification results

6.  **View Results**:
    - **Text Highlighting**:
      - 🟢 **Green**: Statement is supported by sources
      - 🔴 **Red**: Statement is contradicted or disputed
      - ⚪ **Grey/Blue**: Not yet verified or unclear
    - **Evidence Sidebar**: Click on any verified span to see:
      - Verdict (Supported/Contradicted/Unclear)
      - AI explanation
      - Retrieved sources with titles, URLs, and relevance scores
      - Search entry point used by AI

7.  **Stop Tracking**: Click "Stop Tracking" to end the gaze tracking session.
 
4.  **Read the Text**:
    *   Looking at a sentence for 2 seconds triggers verification.
5.  **Verify**:
    *   The system uses **Google Search Grounding** to verify the statement against real-world sources.
    *   **Green**: Confirmed by sources.
    *   **Red**: Disputed/High hallucination score.
    *   **Grey**: Not yet verified.
    *   The right sidebar will show a "Hallucination Score" and a verdict (Supported/Contradicted) along with the actual sources used for grounding.

## Project Structure

```
gaze-llm-hallucination-detection/
├── backend/                          # FastAPI Python backend
│   ├── app/
│   │   ├── main.py                   # Application entry point & WebSocket
│   │   ├── api/
│   │   │   └── endpoints.py          # REST API endpoints
│   │   ├── config/
│   │   │   ├── settings.py           # Configuration constants
│   │   │   └── logging_config.py     # Logging setup
│   │   ├── models/
│   │   │   └── schemas.py            # Pydantic data models
│   │   └── services/
│   │       ├── tobii_service.py      # Tobii SDK integration & gaze streaming
│   │       ├── gemini_service.py     # Gemini API integration
│   │       └── gaze_processing.py    # Gaze data processing utilities
│   ├── pyproject.toml                # Python dependencies
│   ├── requirements.txt              # Alternative dependency format
│   └── .env                          # Environment variables (create this)
│
├── frontend/                         # React TypeScript frontend
│   ├── src/
│   │   ├── main.tsx                  # React entry point
│   │   ├── App.tsx                   # Main application component
│   │   ├── components/
│   │   │   ├── Header.tsx            # Top navigation & controls
│   │   │   ├── TextDisplay.tsx       # Main text area with span highlighting
│   │   │   ├── EvidencePanel.tsx     # Sidebar for verification results
│   │   │   └── GazeCursor.tsx        # Visual gaze cursor overlay
│   │   ├── api/
│   │   │   └── client.ts             # API client & TypeScript interfaces
│   │   └── lib/
│   │       ├── gazeClient.ts         # WebSocket gaze data client
│   │       └── utils.ts              # Utility functions
│   ├── public/
│   │   └── tum_logo.png              # TUM logo
│   ├── package.json                  # Node.js dependencies
│   ├── vite.config.ts                # Vite configuration
│   ├── tailwind.config.js            # Tailwind CSS configuration
│   └── tsconfig.json                 # TypeScript configuration
│
└── README.md                         # This file
```

### Key Files & Their Roles

**Backend:**
- `main.py`: Server initialization, CORS, WebSocket endpoint for gaze streaming
- `endpoints.py`: REST API routes (health, generate, verify, eye tracker status)
- `tobii_service.py`: Eye tracker initialization, connection validation, gaze data streaming
- `gemini_service.py`: Text generation and fact verification with Google Search
- `schemas.py`: Data models for requests/responses

**Frontend:**
- `App.tsx`: Main app logic, state management, gaze-to-span mapping
- `Header.tsx`: UI controls, topic selection, tracking toggle, connection status
- `TextDisplay.tsx`: Renders text with interactive spans, handles gaze intersection
- `EvidencePanel.tsx`: Shows verification results and sources
- `gazeClient.ts`: WebSocket connection for real-time gaze data

## Features

### ✅ Implemented
- ✨ **Eye Tracker Connection Validation**: Real-time hardware detection before starting tracking
- 🎯 **Gaze Tracking**: 120Hz data stream via WebSocket from Tobii Pro eye trackers
- 🧠 **AI Text Generation**: Topic-based paragraph generation using Gemini 2.5 Flash
- 🔍 **Automatic Fact Verification**: Dwell-time triggered verification with Google Search grounding
- 📊 **Visual Feedback**: Color-coded span highlighting based on verification results
- 📚 **Source Citations**: Retrieved web sources with relevance scores
- 🎨 **Modern UI**: Responsive design with Tailwind CSS
- 🔌 **Real-time Communication**: WebSocket for low-latency gaze data streaming
- ⚙️ **Configurable Settings**: Adjustable dwell time and verification parameters
- **🔬 Gaze Data Preprocessing** (NEW):
  - Remove blinks & lost tracking samples
  - Convert raw gaze to fixations & saccades (Salvucci-Goldberg I-VT algorithm)
  - Quality checks: exclude trials with >40% missing data or poor calibration
  - API endpoints for preprocessing and retrieving fixations
  - Comprehensive documentation and examples

### 🚧 Potential Enhancements
- **Regression detection** (re-reading patterns) - experimental code available in `gaze_processing.py`
- **Uncertainty scoring** based on gaze behavior patterns
- Uncertainty heatmaps over text
- Multi-user support
- Session recording and replay
- Advanced gaze metrics (fixation clusters, saccades)
- Custom topic input
- Multi-language support

## Gaze Data Preprocessing

The system now includes a comprehensive preprocessing pipeline for eye-tracking data:

### Quick Start
```bash
# Run database migration
cd backend
python scripts/migrate_add_preprocessing_tables.py

# Test preprocessing with example
python scripts/example_preprocessing.py
```

### API Usage
```bash
# Preprocess gaze data
curl -X POST http://localhost:8002/api/preprocessing/gaze \
  -H "Content-Type: application/json" \
  -d '{
    "session_id": "your-session-uuid",
    "gaze_points": [...],
    "velocity_threshold": 30.0,
    "missing_threshold": 0.4,
    "save_to_db": true
  }'

# Get fixations for a session
curl http://localhost:8002/api/preprocessing/fixations/{session_id}

# Get quality metrics
curl http://localhost:8002/api/preprocessing/quality/{session_id}
```

### Documentation
- **Quick Start**: `backend/docs/PREPROCESSING_QUICKSTART.md`
- **Full Documentation**: `backend/docs/gaze_preprocessing.md`
- **Implementation Details**: `backend/docs/PREPROCESSING_IMPLEMENTATION.md`

## Database Schema

The system uses **Supabase** (cloud PostgreSQL) for data persistence. The database consists of 12 tables:

### Table Population Patterns

| Table | Auto-Populated | Trigger | Description |
|-------|---------------|---------|-------------|
| `sessions` | ✅ Yes | Experiment start | Session metadata (participant ID, start time) |
| `gaze_events` | ✅ Yes | Eye tracker streaming | Raw gaze coordinates (120Hz) |
| `fixations` | ✅ Yes | Done reading (preprocessing) | Detected fixation events from I-VT algorithm |
| `saccades` | ✅ Yes | Done reading (preprocessing) | Detected saccade events from I-VT algorithm |
| `trial_gaze_data` | ✅ Yes | Done reading (preprocessing) | Trial-level gaze statistics |
| `trial_quality_metrics` | ✅ Yes | Done reading (preprocessing) | Data quality metrics (missing %, calibration error) |
| `questionnaire_responses` | ✅ Yes | Questionnaire submission | Post-trial questionnaire answers |
| `gaze_metrics` | ❌ No | Manual span interaction | Span-level dwell time tracking (requires span clicks) |
| `user_gaze_data` | ❌ No | Aggregation endpoint | Call `/experiment/user_gaze_export/{session_id}` |
| `text_generations` | ❌ No | Verification feature | Generated text from LLM (verification mode) |
| `user_interactions` | ❌ No | Verification feature | User interaction logs (verification mode) |
| `verifications` | ❌ No | Verification feature | Fact-checking results (verification mode) |

### Development Scripts

**Test preprocessing pipeline without eye tracker:**
```bash
python scripts/test_preprocessing_with_db.py
```
- Generates 500 synthetic gaze points (3 fixations, 2 saccades, natural jitter)
- Tests I-VT algorithm and database storage
- Populates: sessions, gaze_events, fixations, saccades, trial_quality_metrics, trial_gaze_data

**Inspect database contents:**
```bash
python scripts/inspect_db.py
```
- Shows table schemas and column types
- Displays recent records from sessions and questionnaires
- Verifies database connectivity

**Export data to Parquet:**
```bash
python scripts/export_to_parquet.py
```
- Exports sessions and gaze_events to Parquet format
- Partitioned by session_id for analysis


## Troubleshooting

### Database Issues

**Supabase connection errors:**
- Verify your connection string uses the **Session Pooler** (not Direct Connection)
  - Correct: `aws-[REGION].pooler.supabase.com:5432`
  - Incorrect: `db.[PROJECT_ID].supabase.co:5432` (IPv6, may timeout on IPv4 networks)
- Ensure database password is set in Supabase Dashboard → Settings → Database
- Check that `DATABASE_URL` in `.env` matches your Supabase connection string exactly
- Test connection: `python scripts/inspect_db.py`

**Empty tables after running experiment:**
- `trial_quality_metrics`, `fixations`, `saccades`: Only populate after clicking "Done Reading" on a trial
- `gaze_metrics`: Only populate when you click/interact with specific text spans during reading
- `user_gaze_data`: Requires manual export via `/experiment/user_gaze_export/{session_id}` endpoint
- `text_generations`, `user_interactions`, `verifications`: Only used in verification mode (AppVerification.tsx)

**"schema 'np' does not exist" error:**
- This indicates NumPy type serialization issue (already fixed in preprocessing_service.py)
- Gaze preprocessing (I-VT algorithm) returns numpy types that PostgreSQL cannot serialize
- Solution: `convert_numpy_types()` function converts np.float64, np.integer, np.ndarray to Python native types
- If error persists, ensure you're using the latest version of `backend/app/services/preprocessing_service.py`

### Backend Issues

**"No eye trackers found" warning on startup:**
- This is normal if you don't have a Tobii eye tracker connected
- The app will still run but won't stream gaze data
- Connect a Tobii Pro device via USB and restart the backend

**"Tobii SDK not loaded" error:**
- Ensure Python 3.10 is being used (required for tobii_research)
- Reinstall dependencies: `pip install -e .`
- Check that `tobii-research` is in your installed packages: `pip list | grep tobii`

**Gemini API errors:**
- Verify your API key is correct in `.env`
- Check your API quota at [Google AI Studio](https://aistudio.google.com/)
- Ensure the key has permissions for Gemini and Search Grounding

**WebSocket connection refused:**
- Ensure backend is running on port 8002
- Check firewall settings
- Verify CORS configuration in `main.py`

### Frontend Issues

**"Failed to check eye tracker status" error:**
- Backend might not be running - start it first
- Check backend URL in Vite proxy configuration (`vite.config.ts`)
- Verify network connectivity to `localhost:8002`

**Gaze cursor not appearing:**
- Eye tracker must be connected and validated
- Click "Start Tracking" button
- Check browser console for WebSocket errors

**Text not verifying on dwell:**
- Ensure tracking is active (green status badge)
- Wait full 2 seconds on a single sentence
- Check browser console for API errors
- Verify Gemini API key is configured

**UI not responsive:**
- Clear browser cache
- Check for JavaScript errors in console
- Try a different browser (Chrome/Edge recommended)

### Testing Without Eye Tracker

You can still test the verification features without hardware:

1. **Manual Verification**: Click on any sentence span to manually trigger verification
2. **Mock Mode**: Set `MOCK_LLM_RESPONSE = True` in `backend/app/config/settings.py` to use sample text without API calls
3. **Check API Status**: Visit `http://localhost:8002/api/eye_tracker_status` to see connection status

## Development Tips

### Database Management

**View Supabase dashboard:**
- Go to [app.supabase.com](https://app.supabase.com)
- Navigate to your project → Table Editor
- View all tables, records, and run SQL queries directly

**Reset database (delete all data):**
```bash
python scripts/reset_database.py
```
⚠️ **Warning**: This deletes ALL data from all tables. Use only for testing.

**Create database migration:**
```bash
python scripts/migrate_add_preprocessing_tables.py
```
Adds preprocessing tables (fixations, saccades, trial_gaze_data, trial_quality_metrics) if they don't exist.

### Backend Development
```bash
# Run with auto-reload
cd backend
python app/main.py  # uvicorn reload is enabled by default

# View logs
# Logs are configured in app/config/logging_config.py

# Test API endpoints
curl http://localhost:8002/api/health
curl http://localhost:8002/api/eye_tracker_status
```

### Frontend Development
```bash
# Run dev server
cd frontend
npm run dev

# Type checking
npm run build  # Runs TypeScript compiler

# Linting
npm run lint
```

### API Testing
```bash
# Health check
curl http://localhost:8002/api/health

# Check eye tracker
curl http://localhost:8002/api/eye_tracker_status

# Generate text
curl -X POST http://localhost:8002/api/generate_text \
  -H "Content-Type: application/json" \
  -d '{"prompt": "Science and Technology"}'
```

## Contributing

When contributing to this project:

1. Ensure Python 3.10 is used for backend development
2. Follow TypeScript best practices for frontend
3. Test with and without eye tracker hardware
4. Update this README if adding new features
5. Maintain backward compatibility with existing API endpoints

## Security & Privacy

### API Keys
- **Never commit `.env` files** containing API keys to version control
- Use `.env.example` as a template and create your own `.env` file locally
- Rotate API keys regularly and revoke unused keys
- Keep API keys secure and never share them publicly

### Eye Tracking Data
- Gaze data contains sensitive biometric information
- Ensure GDPR compliance when collecting user data
- Obtain informed consent from participants
- Store data securely and anonymize when possible
- Delete data according to data retention policies

### Environment Configuration
- Backend `.env` file should contain `DATABASE_URL` and `GEMINI_API_KEY`
- Use Supabase Session Pooler connection string for `DATABASE_URL`
- Frontend `.env.local` files are for local development only
- Use environment-specific configurations for production deployments

### Database Security
- **Supabase credentials** contain sensitive connection information
- Never commit `.env` files to version control
- Use Row Level Security (RLS) in Supabase for production deployments
- Rotate database passwords regularly
- Monitor Supabase dashboard for unusual activity

## Technical Notes

### NumPy Type Conversion for Database Storage

The gaze preprocessing pipeline uses the **Salvucci-Goldberg I-VT algorithm** which returns NumPy types (`np.float64`, `np.integer`, `np.ndarray`). PostgreSQL cannot serialize these types directly, resulting in errors like:

```
sqlalchemy.exc.ProgrammingError: (psycopg2.errors.InvalidSchemaName) schema "np" does not exist
LINE 1: INSERT INTO fixations (...) VALUES (..., np.float64(0.5305...
```

**Solution**: The `convert_numpy_types()` function in `backend/app/services/preprocessing_service.py` recursively converts NumPy types to Python native types before database insertion:
- `np.integer` → `int`
- `np.floating` → `float`
- `np.ndarray` → `list`

This conversion is automatically applied to:
- `trial_gaze_data` numeric fields (mean_x, mean_y, std_x, std_y, etc.)
- Fixation and saccade coordinates
- Span-level gaze metrics

### Supabase vs Local PostgreSQL

The project previously used local PostgreSQL but migrated to **Supabase** for:
- **Cloud persistence**: Database accessible from any machine without local server
- **Easier collaboration**: Team members can access shared database
- **Reliability**: No need to manage local PostgreSQL service
- **Scalability**: Supabase provides connection pooling and automatic backups

**Migration steps** (already completed):
1. Created Supabase project and reset database password
2. Updated `DATABASE_URL` in `.env` to Supabase Session Pooler connection string
3. Ran database initialization to create all 12 tables
4. Verified data collection with test experiments

### Environment Configuration
- Backend `.env` file should contain only `GEMINI_API_KEY`
- Frontend `.env.local` files are for local development only
- Use environment-specific configurations for production deployments

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

Developed as part of research at TUM (Technical University of Munich).

## Acknowledgments

- **TUM (Technical University of Munich)** for project support and research facilities
- **Tobii Pro** for eye tracking SDK and hardware
- **Google** for Gemini AI API and Search Grounding capabilities
- **Google** for Gemini AI API and Search Grounding capabilities
- **Open Source Community** - React, FastAPI, TypeScript, and all dependencies

## Recent Changes

### December 2025 Updates
- **Privacy & Consent Flow** (`IntroView.tsx`): 
  - Implemented a multi-step consent form with mandatory checks.
  - Added a scroll-lock mechanism for the usage policy.
  - Applied a consistent **Dark Blue Theme** (`bg-gradient-to-br from-[#1e3a8a] to-[#1e40af]`) to match the premium design.
  - Removed duplicate headers.

- **Interactive Tutorial** (`TutorialView.tsx`): 
  - Added a step-by-step animated tutorial.
  - Replaced the dummy evaluation form with a realistic mockup matching the `Questionnaire` component (Mental Demand slider, discrete confidence buttons).
  - Fixed highlighting bounds and tooltip positioning.

- **Experiment Runner** (`ExperimentRunner.tsx`):
  - Hidden the "NON HALLUCINATED" / "HALLUCINATED" label from the trial header to prevent user bias.
  
- **Post-Experiment Survey** (`PostExperimentView.tsx`):
  - Updated the **Study Context** section with the correct academic citation ("My AI is Lying to Me...").
  - Refined the "Description of past errors" question text for clarity.

- **Completion Page** (`CompletionView.tsx`):
  - Added a dedicated, celebratory end-of-experiment page ("Hooray! All Finished!") with the consistent dark blue design.

- **Trial Ordering Logic** (`latinSquare.experiment.ts`): 
  - **Fixed Block Order**: The experiment now strictly follows the sequence defined in `trials.experiment.ts`.
  - **Latin Square Rotation**: Rotates the starting position per participant while keeping relative order locked.

- **Content Replacement** (`trials.experiment.ts`): 
  - Updated trial questions and answers with revised Non-Hallucinated and Hallucinated text.