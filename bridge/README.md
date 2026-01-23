
# Tobii Bridge (Local → Cloud)

Browsers and cloud servers cannot talk directly to Tobii eye trackers.
The simplest real-experiment setup is:

1) Tobii eye tracker connected to the **experiment PC**
2) A **local bridge** running on that PC reads gaze via the Tobii SDK
3) The bridge streams gaze to the deployed backend (`/ws/ingest_gaze`)
4) The deployed frontend subscribes to the backend gaze stream (`/ws/gaze`)

This repo already contains the bridge at [scripts/gaze_bridge.py](../scripts/gaze_bridge.py).

## Prerequisites (experiment PC)

- Windows machine with the Tobii tracker attached
- Tobii software installed (at minimum: **Tobii Pro Eye Tracker Manager** so the device is discoverable)
- Python 3.10
- Python package `tobii-research` (listed in backend requirements)

## Quick start

From the repo root:

```powershell
python -m pip install -r backend/requirements.txt

# Stream to the deployed backend (Render)
python scripts/gaze_bridge.py --url "wss://gaze-llm-hallucination-backend.onrender.com/ws/ingest_gaze"
```

Or run the helper script:

```powershell
./bridge/run_bridge.ps1
```

## Notes

- If you see "No eye trackers found": check Tobii Pro Eye Tracker Manager, USB/Ethernet, and that Windows can see the device.
- The bridge is intentionally minimal: it forwards the raw Tobii gaze dict. The backend sanitizes NaN/Inf and derives normalized `x/y`.
- For reliability, consider adding local buffering (store to disk if internet drops) and adding an auth token on `/ws/ingest_gaze`.

