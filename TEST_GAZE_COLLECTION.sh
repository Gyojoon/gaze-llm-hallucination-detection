#!/bin/bash
# Quick test to verify gaze data collection is working

echo "=========================================="
echo "GAZE DATA COLLECTION TEST"
echo "=========================================="
echo ""

# 1. Check if backend is running
echo "1️⃣  Checking backend health..."
BACKEND_STATUS=$(curl -s -o /dev/null -w "%{http_code}" http://localhost:8002/api/health)
if [ "$BACKEND_STATUS" = "200" ]; then
    echo "   ✅ Backend is running"
else
    echo "   ❌ Backend is not running (got HTTP $BACKEND_STATUS)"
    echo "   Start the backend: cd backend && python app/main.py"
    exit 1
fi
echo ""

# 2. Check eye tracker status
echo "2️⃣  Checking eye tracker connection..."
TRACKER_RESPONSE=$(curl -s http://localhost:8002/api/eye_tracker_status)
IS_CONNECTED=$(echo $TRACKER_RESPONSE | grep -o '"isConnected":[^,}]*' | grep -o 'true\|false')
if [ "$IS_CONNECTED" = "true" ]; then
    echo "   ✅ Eye tracker is connected"
    echo "   Response: $TRACKER_RESPONSE"
else
    echo "   ⚠️  Eye tracker NOT connected (may be normal for testing)"
    echo "   Response: $TRACKER_RESPONSE"
fi
echo ""

# 3. Instructions
echo "3️⃣  Testing gaze collection manually:"
echo ""
echo "   a) Start the frontend:"
echo "      cd frontend && npm run dev"
echo ""
echo "   b) Open the Experiment UI"
echo ""
echo "   c) Complete one trial with these steps:"
echo "      - Click 'Start Experiment'"
echo "      - Fill in demographics"
echo "      - Select topics"
echo "      - Click on a topic to ask AI"
echo "      - Read the response"
echo "      - Click 'Done Reading'"
echo "      - Observe pink cursor (gaze overlay)"
echo ""
echo "   d) Open browser console (F12) and look for:"
echo "      - 'recordGazePoint' messages"
echo "      - 'Started questionnaire gaze tracking'"
echo "      - 'Submitting questionnaire with X gaze points' (X > 0)"
echo ""
echo "4️⃣  Database verification:"
echo "   After completing at least 1 trial, run:"
echo "   cd backend && python scripts/check_gaze_data.py"
echo ""
echo "   This should show:"
echo "   - 'Raw Gaze Events: > 0'"
echo "   - Trial gaze data records"
echo "   - Sample gaze event timestamps and positions"
echo ""
echo "=========================================="
echo "If you see ✅ everywhere, gaze collection is working!"
echo "=========================================="
