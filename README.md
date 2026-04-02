<div style="display: flex; align-items: center; gap: 20px; border: none;">
  <img src="frontend/public/tum_logo.png" alt="TUM Logo" width="120">
  <h1 style="margin: 0;">Gaze-Based LLM Hallucination Detection</h1>
</div>


## Setup

### 1. Backend

The backend is a Python FastAPI service that handles eye tracking and Gemini integration.

**Requirements:**
- Python 3.10 (required for Tobii Pro SDK compatibility)
- Tobii Pro eye tracker 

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
    
    ```
    
    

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




## Database Schema

The system uses **Supabase** (cloud PostgreSQL) for data persistence. The database consists of 12 tables:

### Table Population Patterns

| Table | Auto-Populated | Trigger | Description |
|-------|---------------|---------|-------------|
| `sessions` |  Yes | Experiment start | Session metadata (participant ID, start time) |
| `gaze_events` |  Yes | Eye tracker streaming | Raw gaze coordinates (120Hz) |
| `fixations` |  Yes | Done reading (preprocessing) | Detected fixation events from I-VT algorithm |
| `saccades` |  Yes | Done reading (preprocessing) | Detected saccade events from I-VT algorithm |
| `trial_gaze_data` |  Yes | Done reading (preprocessing) | Trial-level gaze statistics |
| `trial_quality_metrics` |  Yes | Done reading (preprocessing) | Data quality metrics (missing %, calibration error) |
| `questionnaire_responses` |  Yes | Questionnaire submission | Post-trial questionnaire answers |
| `gaze_metrics` |  No | Manual span interaction | Span-level dwell time tracking (requires span clicks) |
| `user_gaze_data` |  No | Aggregation endpoint | Call `/experiment/user_gaze_export/{session_id}` |
| `text_generations` |  No | Verification feature | Generated text from LLM (verification mode) |
| `user_interactions` |  No | Verification feature | User interaction logs (verification mode) |
| `verifications` |  No | Verification feature | Fact-checking results (verification mode) |
