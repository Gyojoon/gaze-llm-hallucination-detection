import asyncio
import argparse
import sys
import logging
import json
import tobii_research as tr
import websockets

# Configure logging
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

CLOUD_URL = "wss://gaze-llm-hallucination-backend.onrender.com/ws/ingest_gaze"

class GazeBridge:
    def __init__(self, backend_url):
        self.backend_url = backend_url
        self.eye_tracker = None
        self.websocket = None
        self.loop = None

    def find_eye_tracker(self):
        logger.info("Searching for eye trackers...")
        trackers = tr.find_all_eyetrackers()
        if not trackers:
            logger.error("No eye trackers found!")
            return None
        tracker = trackers[0]
        logger.info(f"Found: {tracker.model} ({tracker.address})")
        return tracker

    def gaze_callback(self, gaze_data):
        """Callback from Tobii SDK. Runs in thread."""
        if self.websocket and self.loop:
            # Prepare minimal payload to save bandwidth
            # We send the raw dict, letting backend process it
            try:
                # Use call_soon_threadsafe to schedule sending on the asyncio loop
                self.loop.call_soon_threadsafe(
                    asyncio.create_task, 
                    self.websocket.send(json.dumps(gaze_data))
                )
            except Exception as e:
                pass # Don't crash callback on network error

    async def run(self):
        self.loop = asyncio.get_running_loop()
        
        self.eye_tracker = self.find_eye_tracker()
        if not self.eye_tracker:
            logger.warning("Continuing in MOCK mode (no tracker found).")
            # You could add mock data generation here if needed
            return

        while True:
            try:
                logger.info(f"Connecting to Cloud Backend: {self.backend_url}")
                async with websockets.connect(self.backend_url) as ws:
                    self.websocket = ws
                    logger.info("Connected! Streaming gaze data...")
                    
                    # Start tracking
                    self.eye_tracker.subscribe_to(tr.EYETRACKER_GAZE_DATA, self.gaze_callback, as_dictionary=True)
                    
                    # Keep connection open until it fails
                    await ws.wait_closed()
            
            except Exception as e:
                logger.error(f"Connection error: {e}")
                logger.info("Reconnecting in 5 seconds...")
            
            finally:
                # Ensure we stop tracking if connection drops
                try:
                    self.eye_tracker.unsubscribe_from(tr.EYETRACKER_GAZE_DATA, self.gaze_callback)
                except:
                    pass
                self.websocket = None
            
            await asyncio.sleep(5)

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Bridge local Tobii data to Cloud Backend")
    parser.add_argument("--url", default=CLOUD_URL, help="WebSocket ingest URL")
    args = parser.parse_args()

    bridge = GazeBridge(args.url)
    try:
        asyncio.run(bridge.run())
    except KeyboardInterrupt:
        pass
