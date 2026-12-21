import math
import time
from collections import deque
from collections.abc import Callable
from threading import Lock


class RateLimiter:
    """
    Sliding-window limiter: at most `limit` hits per key within `window` seconds.

    In-memory and per-process: correct for a single instance; resets on restart.
    The clock is injectable so behaviour can be tested without sleeping.
    """

    def __init__(self, limit: int, window: float, clock: Callable[[], float] = time.monotonic) -> None:
        if limit < 1 or window <= 0:
            raise ValueError("limit must be >= 1 and window > 0")
        self.limit = limit
        self.window = window
        self._clock = clock
        self._hits: dict[str, deque[float]] = {}
        self._lock = Lock()

    def hit(self, key: str) -> int:
        """Record a hit. Returns 0 if allowed, else whole seconds until the next hit would be allowed."""
        now = self._clock()
        with self._lock:
            self._prune(now)
            hits = self._hits.setdefault(key, deque())
            if len(hits) >= self.limit:
                return max(1, math.ceil(hits[0] + self.window - now))
            hits.append(now)
            return 0

    def _prune(self, now: float) -> None:
        cutoff = now - self.window
        for key in list(self._hits):
            hits = self._hits[key]
            while hits and hits[0] <= cutoff:
                hits.popleft()
            if not hits:
                del self._hits[key]  # keeps memory bounded by active clients

    def tracked_keys(self) -> int:
        return len(self._hits)
