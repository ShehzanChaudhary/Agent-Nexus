import re
from typing import Annotated
from urllib.parse import urlparse

from pydantic import AfterValidator, BaseModel, StringConstraints

MAX_HEADERS = 20
_HEADER_NAME_RE = re.compile(r"^[A-Za-z0-9!#$%&'*+.^_`|~-]+$")


def reject_null_fields(model: BaseModel, fields: tuple[str, ...]) -> None:
    """In PATCH, field: null is incorrect for field which have not null in DB"""
    for field in fields:
        if field in model.model_fields_set and getattr(model, field) is None:
            raise ValueError(f"{field} cannot be null")


def validate_endpoint_url(value: str) -> str:
    parsed = urlparse(value)
    if parsed.scheme not in ("http", "https") or not parsed.netloc:
        raise ValueError("url must be a valid http(s) URL")
    return value


def validate_headers(value: dict[str, str]) -> dict[str, str]:
    if len(value) > MAX_HEADERS:
        raise ValueError(f"at most {MAX_HEADERS} headers are allowed")
    for name, header_value in value.items():
        if not _HEADER_NAME_RE.fullmatch(name):
            raise ValueError(f"invalid header name: {name!r}")
        if "\r" in header_value or "\n" in header_value:
            # Dont include value in message it may contain secret
            raise ValueError(f"value of header {name!r} must not contain line breaks")
    return value


# Reusable field types
Description = Annotated[str, StringConstraints(strip_whitespace=True, max_length=1000)]
EndpointUrl = Annotated[
    str,
    StringConstraints(strip_whitespace=True, min_length=1, max_length=500),
    AfterValidator(validate_endpoint_url),
]
Headers = Annotated[dict[str, str], AfterValidator(validate_headers)]