"""
EXPERIMENTAL / FUTURE USE

This module implements regression detection and uncertainty scoring based on gaze patterns.
Currently NOT USED in the main application (which uses simpler dwell-time triggering).

This code is kept for potential future enhancement to detect:
- Re-reading patterns (user looks back at previously read text)
- Regression detection (multiple visits to same span)
- Uncertainty scoring based on gaze behavior

See README.md "Potential Enhancements" section for planned features.
"""

from typing import List, Dict
from app.models.schemas import GazeEvent, SpanUncertainty

class GazeProcessor:
    def process(self, events: List[GazeEvent]) -> List[SpanUncertainty]:
        # Group events by spanId
        span_stats: Dict[str, Dict] = {}
        
        # Sort events by timestamp
        sorted_events = sorted(events, key=lambda e: e.timestamp)
        
        if not sorted_events:
            return []

        # Calculate dwell times and transitions
        current_span = None
        last_timestamp = sorted_events[0].timestamp
        
        # Simple heuristic tracking
        # We need to track regressions (going back to a span that appeared earlier in the sequence)
        # But here we just receive a batch. We assume the batch is a window of recent activity.
        
        for event in sorted_events:
            span_id = event.spanId
            if not span_id:
                continue
                
            dt = event.timestamp - last_timestamp
            last_timestamp = event.timestamp
            
            # Skip large gaps (e.g. blinks or lost tracking)
            if dt > 100000: # 100ms
                dt = 0
            
            if span_id not in span_stats:
                span_stats[span_id] = {
                    "dwell_time": 0.0,
                    "fixations": 0,
                    "entries": 0
                }
            
            span_stats[span_id]["dwell_time"] += dt
            
            if span_id != current_span:
                span_stats[span_id]["entries"] += 1
                current_span = span_id
        
        results = []
        for span_id, stats in span_stats.items():
            # Heuristic: High dwell time or multiple entries (regressions/rereading) -> Uncertainty
            # Normalize dwell time (mock threshold: 2 seconds = 2,000,000 microseconds)
            dwell_score = min(1.0, stats["dwell_time"] / 2000000.0)
            
            # Entries score: if visited more than once, increase uncertainty
            entry_score = 0.0
            if stats["entries"] > 1:
                entry_score = 0.5
            if stats["entries"] > 2:
                entry_score = 0.8
                
            total_uncertainty = max(dwell_score, entry_score)
            
            # Only report if uncertainty is significant
            if total_uncertainty > 0.3:
                reason = []
                if dwell_score > 0.3:
                    reason.append("Long dwell time")
                if entry_score > 0.3:
                    reason.append("Re-reading detected")
                
                results.append(SpanUncertainty(
                    spanId=span_id,
                    uncertaintyScore=total_uncertainty,
                    reason=", ".join(reason)
                ))
                
        return results

gaze_processor = GazeProcessor()
