import time
import asyncio
import logging
from typing import AsyncGenerator, Dict, Any, Optional

logger = logging.getLogger(__name__)

try:
    import tobii_research as tr
except ImportError:
    tr = None
    logger.warning("tobii_research module not found. Eye tracking will not work.")

class TobiiService:
    def __init__(self):
        self.eye_tracker = None
        self.is_tracking = False
        self._queues: set[asyncio.Queue] = set()
        self._loop: Optional[asyncio.AbstractEventLoop] = None
        self._lock = asyncio.Lock()

    def initialize(self):
        """Initializes the Tobii eye tracker connection."""
        if tr is None:
            logger.error("Tobii SDK not loaded. Cannot initialize eye tracker.")
            return

        try:
            logger.info(f"Tobii SDK version: {tr.__version__}")
            logger.info("Searching for eye trackers...")
            found_eyetrackers = tr.find_all_eyetrackers()
            
            if not found_eyetrackers:
                logger.warning("No eye trackers found.")
            else:
                my_eyetracker = found_eyetrackers[0]
                self.eye_tracker = my_eyetracker
                logger.info("Address: " + my_eyetracker.address)
                logger.info("Model: " + my_eyetracker.model)
        except Exception as e:
            logger.error(f"Error initializing Tobii eye tracker: {e}")

    def get_connection_status(self) -> dict:
        """Returns the current connection status of the eye tracker."""
        if tr is None:
            return {
                "isConnected": False,
                "deviceInfo": None,
                "error": "Tobii SDK not installed"
            }
        
        try:
            # Try to find eye trackers
            found_eyetrackers = tr.find_all_eyetrackers()
            
            if not found_eyetrackers:
                return {
                    "isConnected": False,
                    "deviceInfo": None,
                    "error": "No eye tracker devices found"
                }
            
            # Get the first eye tracker
            eye_tracker = found_eyetrackers[0]
            device_info = f"{eye_tracker.model} ({eye_tracker.address})"
            
            # Update the stored eye tracker if not already set
            if not self.eye_tracker:
                self.eye_tracker = eye_tracker
            
            return {
                "isConnected": True,
                "deviceInfo": device_info,
                "error": None
            }
        except Exception as e:
            logger.error(f"Error checking eye tracker connection: {e}")
            return {
                "isConnected": False,
                "deviceInfo": None,
                "error": str(e)
            }

    def shutdown(self):
        """Cleans up resources."""
        if self.eye_tracker:
            try:
                self.eye_tracker.unsubscribe_from(tr.EYETRACKER_GAZE_DATA, self.gaze_data_callback)
            except Exception:
                pass
        self.is_tracking = False
        logger.info("Tobii service shut down.")

    def _process_gaze_data(self, gaze_data) -> Optional[Dict[str, Any]]:
        """Extracts and validates gaze data."""
        # logger.debug(f"Raw gaze data keys: {gaze_data.keys()}") # Uncomment for verbose debugging
        try:
            left_eye = gaze_data.get('left_gaze_point_on_display_area', (float('nan'), float('nan')))
            right_eye = gaze_data.get('right_gaze_point_on_display_area', (float('nan'), float('nan')))
            
            lx, ly = left_eye
            rx, ry = right_eye
            
            # Check for validity (not NaN)
            valid_l = (lx == lx) and (ly == ly)
            valid_r = (rx == rx) and (ry == ry)
            
            x, y = 0.0, 0.0
            valid = False
            
            if valid_l and valid_r:
                x, y = (lx + rx) / 2, (ly + ry) / 2
                valid = True
            elif valid_l:
                x, y = lx, ly
                valid = True
            elif valid_r:
                x, y = rx, ry
                valid = True
                
            if valid:
                return {
                    "x": x,
                    "y": y,
                    "timestamp": gaze_data.get('system_time_stamp', time.time() * 1000000)
                }
        except Exception as e:
            logger.warning(f"Error processing gaze data: {e}")
        
        return None

    def gaze_data_callback(self, gaze_data):
        """Callback for Tobii SDK. Runs in a separate thread."""
        data = self._process_gaze_data(gaze_data)
        if data and self._loop:
            # Broadcast to all active queues
            # Create a copy of the set to avoid runtime errors if set changes during iteration
            # although in CPython this might be safe enough, explicit copy is safer
            # However, we are in a different thread, so we should be careful.
            # We rely on the fact that we only read the set here.
            # Ideally we'd use a thread-safe copy or lock, but for simplicity:
            try:
                if self._loop.is_running():
                    for q in list(self._queues):
                        self._loop.call_soon_threadsafe(q.put_nowait, data)
            except Exception:
                pass

    async def gaze_stream(self) -> AsyncGenerator[Dict[str, Any], None]:
        """Yields gaze data stream."""
        if not self.eye_tracker:
            logger.error("No eye tracker connected. Cannot stream gaze data.")
            return

        queue = asyncio.Queue()
        
        async with self._lock:
            self._queues.add(queue)
            # If this is the first subscriber, start tracking
            if len(self._queues) == 1:
                self.is_tracking = True
                self._loop = asyncio.get_running_loop()
                try:
                    self.eye_tracker.subscribe_to(tr.EYETRACKER_GAZE_DATA, self.gaze_data_callback, as_dictionary=True)
                    logger.info("Subscribed to gaze data.")
                except Exception as e:
                    logger.error(f"Error subscribing to gaze data: {e}")
                    self._queues.remove(queue)
                    return

        try:
            while True:
                # Wait for data
                data = await queue.get()
                yield data
        except asyncio.CancelledError:
            pass
        finally:
            async with self._lock:
                self._queues.discard(queue)
                # If no more subscribers, stop tracking
                if len(self._queues) == 0:
                    self.is_tracking = False
                    try:
                        self.eye_tracker.unsubscribe_from(tr.EYETRACKER_GAZE_DATA, self.gaze_data_callback)
                        logger.info("Unsubscribed from gaze data.")
                    except Exception as e:
                        logger.error(f"Error unsubscribing: {e}")
                    self._loop = None



tobii_service = TobiiService()
