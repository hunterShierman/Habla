"""Backend errors translated to HTTP at the application boundary."""


class BackendError(Exception):
    def __init__(self, detail: str, *, headers: dict[str, str] | None = None):
        super().__init__(detail)
        self.headers = headers


class NotFound(BackendError):
    pass


class Conflict(BackendError):
    pass


class InvalidOperation(BackendError):
    pass


class TrialExhausted(BackendError):
    pass


class RateLimited(BackendError):
    pass


class Unavailable(BackendError):
    pass


class StorageUnavailable(Unavailable):
    pass
