import pytest

from app.core.rate_limit import RateLimiter


class FakeClock:
    def __init__(self) -> None:
        self.now = 1000.0

    def __call__(self) -> float:
        return self.now


@pytest.fixture
def clock() -> FakeClock:
    return FakeClock()


def test_allows_up_to_limit_then_blocks(clock: FakeClock) -> None:
    limiter = RateLimiter(limit=3, window=60, clock=clock)
    assert [limiter.hit("a") for _ in range(3)] == [0, 0, 0]
    assert limiter.hit("a") > 0


def test_reports_seconds_until_next_allowed_hit(clock: FakeClock) -> None:
    limiter = RateLimiter(limit=1, window=60, clock=clock)
    limiter.hit("a")
    clock.now += 45
    assert limiter.hit("a") == 15


def test_window_expiry_allows_again(clock: FakeClock) -> None:
    limiter = RateLimiter(limit=1, window=60, clock=clock)
    limiter.hit("a")
    clock.now += 60
    assert limiter.hit("a") == 0


def test_keys_are_independent(clock: FakeClock) -> None:
    limiter = RateLimiter(limit=1, window=60, clock=clock)
    limiter.hit("a")
    assert limiter.hit("b") == 0


def test_blocked_attempts_do_not_extend_the_window(clock: FakeClock) -> None:
    limiter = RateLimiter(limit=1, window=60, clock=clock)
    limiter.hit("a")
    for _ in range(10):
        clock.now += 5
        limiter.hit("a")
    clock.now = 1000 + 60
    assert limiter.hit("a") == 0


def test_forgets_expired_clients(clock: FakeClock) -> None:
    limiter = RateLimiter(limit=5, window=60, clock=clock)
    for i in range(100):
        limiter.hit(f"client-{i}")
    clock.now += 61
    limiter.hit("new")
    assert limiter.tracked_keys() == 1


@pytest.mark.parametrize("limit, window", [(0, 60), (1, 0), (-1, -1)])
def test_rejects_nonsense_configuration(limit: int, window: float) -> None:
    with pytest.raises(ValueError):
        RateLimiter(limit=limit, window=window)
