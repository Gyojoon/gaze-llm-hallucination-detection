# Frontend – Gaze Hallucination Study (Phase 1)

This folder contains the React + TypeScript SPA for the experiment UI.

## Run the frontend

```powershell
cd "c:\Users\gugyo\OneDrive - TUM\gaze-llm-hallucination-detection\frontend"
npm install
npm run dev
```

Open the URL printed by Vite.

## Where to configure

- `src/config.ts`: typing delays, gaze settings, total trials.
- `src/data/mockTrial.ts`: placeholder content for a single trial.
- Backend URLs (coming later): integrate in a future `src/api/experiment.ts`.
- Post-questionnaire Google Form link: set `VITE_POST_QUESTIONNAIRE_URL` (and optionally `VITE_POST_QUESTIONNAIRE_PARTICIPANT_ENTRY`) in `.env.local`.

## Key components
- `components/Questionnaire.tsx`: Q1–Q3 with conditional Q3 and validation.
- `components/GazeOverlay.tsx`: Mock gaze cursor overlay; easy to swap to WebSocket later.
- `hooks/useTypingAnswer.ts`: Handles randomized delay and chunked typing.
- `hooks/useMockGaze.ts`: Simple circular motion mock gaze stream.

## Next steps

- Add API module to persist questionnaire answers and fetch participant order.
- Implement Latin-square assignment and multi-trial navigation.
- Replace mock gaze with real backend WebSocket (configure in `config.ts`).
