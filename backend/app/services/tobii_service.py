import time
import asyncio
import logging
import json
import math
import os
from typing import AsyncGenerator, Dict, Any, Optional

logger = logging.getLogger(__name__)

def sanitize_for_json(obj: Any) -> Any:
    """Recursively sanitize an object to be JSON-serializable.
    
    Converts NaN and Inf to null, which is valid JSON.
    """
    if isinstance(obj, float):
        if math.isnan(obj) or math.isinf(obj):
            return None
        return obj
    elif isinstance(obj, dict):
        return {k: sanitize_for_json(v) for k, v in obj.items()}
    elif isinstance(obj, (list, tuple)):
        return [sanitize_for_json(item) for item in obj]
    return obj

try:
    import tobii_research as tr
except ImportError:
    tr = None
    logger.warning("tobii_research module not found. Eye tracking will not work.")

class TobiiService:
    def __init__(self):
        self.eye_tracker = None
        self.is_tracking = False
        self.current_session_id: Optional[int] = None
        self._queues: set[asyncio.Queue] = set()
        self._loop: Optional[asyncio.AbstractEventLoop] = None
        self._lock = asyncio.Lock()
        self._subscribed_to_device = False
        # When running against a cloud backend, Tobii hardware is not attached to the server.
        # In that setup a local bridge streams Tobii SDK gaze events into /ws/ingest_gaze.
        # Track last-seen time to report connection status based on external streaming.
        self._last_external_gaze_received_at_monotonic: Optional[float] = None

    def set_session(self, session_id: Optional[int]):
        """Set the currently active session id.

        The backend uses this to associate live gaze data with a session.
        In cloud deployments this is typically only used for metadata/UI,
        since raw gaze persistence is handled elsewhere.
        """
        self.current_session_id = session_id

    def _find_eye_tracker(self) -> Optional[Any]:
        """Find and return the first available eye tracker."""
        if tr is None:
            return None
        try:
            found_eyetrackers = tr.find_all_eyetrackers()
            return found_eyetrackers[0] if found_eyetrackers else None
        except Exception as e:
            logger.error(f"Error finding eye trackers: {e}")
            return None

    def initialize(self):
        """Initializes the Tobii eye tracker connection."""
        if tr is None:
            logger.error("Tobii SDK not loaded. Cannot initialize eye tracker.")
            return

        logger.info(f"Tobii SDK version: {tr.__version__}")
        logger.info("Searching for eye trackers...")
        
        self.eye_tracker = self._find_eye_tracker()
        if self.eye_tracker:
            logger.info(f"Found: {self.eye_tracker.model} ({self.eye_tracker.address})")
        else:
            logger.warning("No eye trackers found.")

    def get_connection_status(self) -> dict:
        """Returns the current connection status of the eye tracker."""
        # Prefer externally ingested gaze (bridge) if it is actively streaming.
        # This is the expected setup for deployed/cloud backends.
        # Default chosen to tolerate brief network hiccups
        stream_timeout_s = float(os.getenv("EYE_TRACKER_STREAM_TIMEOUT_S") or os.getenv("EYE_TRACKER_STREAM_TIMEOUT_SEC") or "5")
        if self._last_external_gaze_received_at_monotonic is not None:
            age_s = time.monotonic() - self._last_external_gaze_received_at_monotonic
            if age_s <= stream_timeout_s:
                return {
                    "isConnected": True,
                    "deviceInfo": f"External bridge streaming (last seen {age_s:.1f}s ago)",
                    "error": None,
                }

        if tr is None:
            return {
                "isConnected": False,
                "deviceInfo": None,
                "error": "No external gaze stream detected (start the gaze bridge); Tobii SDK not installed on server",
            }
        
        eye_tracker = self._find_eye_tracker()
        if not eye_tracker:
            return {
                "isConnected": False,
                "deviceInfo": None,
                "error": "No eye tracker devices found"
            }
        
        # Update stored eye tracker if not set
        if not self.eye_tracker:
            self.eye_tracker = eye_tracker
        
        return {
            "isConnected": True,
            "deviceInfo": f"{eye_tracker.model} ({eye_tracker.address})",
            "error": None
        }
    
    def get_eye_tracker_info(self) -> Dict[str, Optional[str]]:
        """Get eye tracker model and serial information.
        
        Returns:
            Dictionary with model and serial_number keys
        """
        if self.eye_tracker:
            return {
                "model": self.eye_tracker.model,
                "serial_number": self.eye_tracker.serial_number
            }
        return {"model": None, "serial_number": None}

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
        """Extracts and validates gaze data, including validity flags."""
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
                
            # Per-eye validity flags (best-effort; Tobii returns 0/1 or bool)
            lv_raw = gaze_data.get('left_gaze_point_validity')
            rv_raw = gaze_data.get('right_gaze_point_validity')
            left_valid = bool(lv_raw == 1 or lv_raw is True)
            right_valid = bool(rv_raw == 1 or rv_raw is True)

            if valid:
                return {
                    "session_id": self.current_session_id,
                    "x": x,
                    "y": y,
                    "timestamp": gaze_data.get('system_time_stamp', time.time() * 1000000),
                    "left_validity": left_valid if (lv_raw is not None) else None,
                    "right_validity": right_valid if (rv_raw is not None) else None,
                    "raw_data": sanitize_for_json(gaze_data)
                }
        except Exception as e:
            logger.warning(f"Error processing gaze data: {e}")
        
        return None

    def gaze_data_callback(self, gaze_data):
        """Callback for Tobii SDK. Runs in a separate thread."""
        data = self._process_gaze_data(gaze_data)
        if data and self._loop:
            # Stream to WebSocket clients
            try:
                if self._loop.is_running():
                    for q in list(self._queues):
                        self._loop.call_soon_threadsafe(q.put_nowait, data)
            except Exception:
                pass

    def process_external_gaze(self, gaze_data: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        """Inject externally received gaze data (e.g. from local bridge).

        Returns the processed event dict (or None) so callers can persist it.
        """
        # Mark the external stream as alive as soon as we receive a message.
        self._last_external_gaze_received_at_monotonic = time.monotonic()

        if "x" in gaze_data and "y" in gaze_data:
            data = dict(gaze_data)
            # Ensure a session_id is attached if the sender didn't provide one.
            if data.get("session_id") is None:
                data["session_id"] = self.current_session_id
        else:
            data = self._process_gaze_data(gaze_data)

        if not data:
            return None

        # Stream to WebSocket clients
        if not self._loop:
            try:
                self._loop = asyncio.get_running_loop()
            except RuntimeError:
                return data

        try:
            for q in list(self._queues):
                self._loop.call_soon_threadsafe(q.put_nowait, data)
        except Exception:
            pass

        return data

    async def gaze_stream(self) -> AsyncGenerator[Dict[str, Any], None]:
        """Yields gaze data stream.

        In cloud deployments (Render), there is no local Tobii device. In that case
        this stream will yield externally ingested gaze from /ws/ingest_gaze.
        """
        queue: asyncio.Queue = asyncio.Queue()

        async with self._lock:
            self._queues.add(queue)
            # If this is the first subscriber, start tracking
            if len(self._queues) == 1:
                self.is_tracking = True
                self._loop = asyncio.get_running_loop()

                if tr is not None and self.eye_tracker is not None:
                    try:
                        self.eye_tracker.subscribe_to(
                            tr.EYETRACKER_GAZE_DATA,
                            self.gaze_data_callback,
                            as_dictionary=True,
                        )
                        self._subscribed_to_device = True
                        logger.info("Subscribed to local Tobii gaze data.")
                    except Exception as e:
                        logger.error(f"Error subscribing to local Tobii gaze data: {e}")
                        self._queues.remove(queue)
                        return
                else:
                    self._subscribed_to_device = False
                    logger.info("No local Tobii device available; waiting for externally ingested gaze.")

        try:
            while True:
                data = await queue.get()
                yield data
        except asyncio.CancelledError:
            pass
        finally:
            async with self._lock:
                self._queues.discard(queue)
                if len(self._queues) == 0:
                    self.is_tracking = False
                    if self._subscribed_to_device and tr is not None and self.eye_tracker is not None:
                        try:
                            self.eye_tracker.unsubscribe_from(tr.EYETRACKER_GAZE_DATA, self.gaze_data_callback)
                            logger.info("Unsubscribed from local Tobii gaze data.")
                        except Exception as e:
                            logger.error(f"Error unsubscribing: {e}")
                    self._subscribed_to_device = False
                    self._loop = None

tobii_service = TobiiService()
