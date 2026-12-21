from starlette.requests import Request

from app.core.client_ip import client_ip
from app.core.config import Settings


def request(headers: dict[str, str], host: str = "10.0.0.1") -> Request:
    return Request({
        "type": "http",
        "headers": [(k.lower().encode(), v.encode()) for k, v in headers.items()],
        "client": (host, 1234),
    })


def test_uses_socket_address_by_default_and_ignores_spoofable_headers() -> None:
    settings = Settings(_env_file=None)
    assert client_ip(request({"x-forwarded-for": "1.2.3.4"}), settings) == "10.0.0.1"


def test_uses_configured_proxy_header() -> None:
    settings = Settings(_env_file=None, client_ip_header="x-real-ip")
    assert client_ip(request({"x-real-ip": "203.0.113.7"}), settings) == "203.0.113.7"


def test_takes_first_entry_of_a_forwarded_list() -> None:
    settings = Settings(_env_file=None, client_ip_header="x-forwarded-for")
    assert client_ip(request({"x-forwarded-for": "203.0.113.7, 10.1.1.1"}), settings) == "203.0.113.7"


def test_falls_back_to_socket_when_header_missing() -> None:
    settings = Settings(_env_file=None, client_ip_header="x-real-ip")
    assert client_ip(request({}), settings) == "10.0.0.1"
