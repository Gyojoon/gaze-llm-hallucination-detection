import time
import asyncio
import logging
import json
import math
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
        self._queues: set[asyncio.Queue] = set()
        self._loop: Optional[asyncio.AbstractEventLoop] = None
        self._lock = asyncio.Lock()
        self.current_session_id: Optional[int] = None  # For database logging
        self.gaze_buffer: list[Dict[str, Any]] = []  # Buffer for batch inserts
        self.buffer_size = 100  # Save to DB every N events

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
        if tr is None:
            return {
                "isConnected": False,
                "deviceInfo": None,
                "error": "Tobii SDK not installed"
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
    
    def set_session(self, session_id: Optional[int]):
        """Set the current session ID for database logging.
        
        Args:
            session_id: Database session ID to associate gaze events with
        """
        self.current_session_id = session_id
        self.gaze_buffer.clear()
        logger.info(f"Tobii service session set to: {session_id}")
    
    def get_current_session_id(self) -> Optional[int]:
        """Get the current session ID.
        
        Returns:
            Current session ID or None if no active session
        """
        return self.current_session_id
    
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
    
    def flush_gaze_buffer(self):
        """Flush gaze buffer to database if enabled."""
        if not self.gaze_buffer or not self.current_session_id:
            return
        
        try:
            from app.database.database import database
            from app.database.service import db_service
            
            with database.session_scope() as db:
                db_service.save_gaze_events_bulk(
                    db,
                    self.current_session_id,
                    self.gaze_buffer
                )
            logger.debug(f"Flushed {len(self.gaze_buffer)} gaze events to database")
            self.gaze_buffer.clear()
        except Exception as e:
            logger.error(f"Error flushing gaze buffer to database: {e}")
            self.gaze_buffer.clear()  # Clear to prevent memory buildup

    def shutdown(self):
        """Cleans up resources."""
        # Flush any remaining gaze data
        self.flush_gaze_buffer()
        
        if self.eye_tracker:
            try:
                self.eye_tracker.unsubscribe_from(tr.EYETRACKER_GAZE_DATA, self.gaze_data_callback)
            except Exception:
                pass
        self.is_tracking = False
        logger.info("Tobii service shut down.")

    def _process_gaze_data(self, gaze_data) -> Optional[Dict[str, Any]]:
        """Extracts and validates gaze data, including validity flags.

        Returns normalized coordinates (0..1), microsecond timestamp,
        per-eye validity flags when available, and attaches the raw payload
        for optional downstream analysis.
        """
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
                    "x": x,
                    "y": y,
                    "timestamp": gaze_data.get('system_time_stamp', time.time() * 1000000),
                    "left_validity": left_valid if (lv_raw is not None) else None,
                    "right_validity": right_valid if (rv_raw is not None) else None,
                    # Attach raw data for offline analysis; sanitize NaN/Inf values for JSON storage
                    "raw_data": sanitize_for_json(gaze_data)
                }
        except Exception as e:
            logger.warning(f"Error processing gaze data: {e}")
        
        return None

    def gaze_data_callback(self, gaze_data):
        """Callback for Tobii SDK. Runs in a separate thread."""
        data = self._process_gaze_data(gaze_data)
        if data and self._loop:
            # Buffer for database if session is active
            if self.current_session_id:
                self.gaze_buffer.append(data)
                if len(self.gaze_buffer) >= self.buffer_size:
                    # Schedule flush on event loop
                    self._loop.call_soon_threadsafe(self.flush_gaze_buffer)
            
            # Stream to WebSocket clients
            try:
                if self._loop.is_running():
                    for q in list(self._queues):
                        self._loop.call_soon_threadsafe(q.put_nowait, data)
            except Exception:
                pass

    async def process_external_gaze(self, gaze_data: Dict[str, Any]):
        """Inject externally received gaze data (e.g. from local bridge)."""
        # Ensure data is processed/valid
        # If it's already processed (has x/y), use it directly
        # If it's raw tobii data, process it
        if "x" in gaze_data and "y" in gaze_data:
            data = gaze_data
        else:
            data = self._process_gaze_data(gaze_data)

        if data:
            # Buffer for database if session is active
            if self.current_session_id:
                self.gaze_buffer.append(data)
                if len(self.gaze_buffer) >= self.buffer_size:
                    if self._loop:
                         self._loop.call_soon_threadsafe(self.flush_gaze_buffer)
                    else:
                        # Fallback if no loop captured yet
                        try:
                            loop = asyncio.get_running_loop()
                            loop.call_soon_threadsafe(self.flush_gaze_buffer)
                        except RuntimeError:
                            pass
            
            # Stream to WebSocket clients
            # We need a loop to put into queues
            if not self._loop:
                try:
                    self._loop = asyncio.get_running_loop()
                except RuntimeError:
                    return

            try:
                for q in list(self._queues):
                    self._loop.call_soon_threadsafe(q.put_nowait, data)
            except Exception:
                pass

    async def gaze_stream(self) -> AsyncGenerator[Dict[str, Any], None]:
        """Yields gaze data stream."""
        # Allow streaming even without eye tracker if we expect external data
        # if not self.eye_tracker:
        #     logger.error("No eye tracker connected. Cannot stream gaze data.")
        #     return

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
