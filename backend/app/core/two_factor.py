from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime, timedelta, timezone
from hashlib import sha256
from secrets import token_urlsafe


@dataclass
class TwoFactorChallenge:
    username: str
    code: str
    expires_at: datetime


_CHALLENGES: dict[str, TwoFactorChallenge] = {}


def _generate_code(username: str) -> str:
    digest = sha256(f"{username}:{datetime.now(timezone.utc).strftime('%Y%m%d%H%M')}".encode()).hexdigest()
    return str(int(digest[:12], 16) % 1_000_000).zfill(6)


def create_two_factor_challenge(username: str, ttl_minutes: int = 10) -> dict[str, str]:
    challenge_id = token_urlsafe(16)
    code = _generate_code(username)
    _CHALLENGES[challenge_id] = TwoFactorChallenge(
        username=username,
        code=code,
        expires_at=datetime.now(timezone.utc) + timedelta(minutes=ttl_minutes),
    )
    return {"challenge_id": challenge_id, "delivery": "local-demo", "expires_in_minutes": str(ttl_minutes), "code": code}


def verify_two_factor_challenge(challenge_id: str, code: str) -> str | None:
    challenge = _CHALLENGES.get(challenge_id)
    if challenge is None:
        return None
    if datetime.now(timezone.utc) > challenge.expires_at:
        _CHALLENGES.pop(challenge_id, None)
        return None
    if challenge.code != code:
        return None

    _CHALLENGES.pop(challenge_id, None)
    return challenge.username