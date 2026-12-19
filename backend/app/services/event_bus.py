"""In-process event bus used for SSE incident updates."""

from __future__ import annotations

import asyncio
from collections import defaultdict
from threading import Lock
from typing import Any


class EventBus:
    def __init__(self) -> None:
        self._subscribers: dict[
            str, list[tuple[asyncio.Queue, asyncio.AbstractEventLoop]]
        ] = defaultdict(list)
        self._lock = Lock()

    def subscribe(self, incident_id: str) -> asyncio.Queue:
        queue: asyncio.Queue = asyncio.Queue(maxsize=100)
        loop = asyncio.get_running_loop()
        with self._lock:
            self._subscribers[incident_id].append((queue, loop))
        return queue

    def unsubscribe(self, incident_id: str, queue: asyncio.Queue) -> None:
        with self._lock:
            listeners = self._subscribers.get(incident_id, [])
            self._subscribers[incident_id] = [
                (subscribed_queue, loop)
                for subscribed_queue, loop in listeners
                if subscribed_queue is not queue
            ]
            if not self._subscribers[incident_id]:
                self._subscribers.pop(incident_id, None)

    async def publish(self, incident_id: str, payload: dict[str, Any]) -> None:
        self.publish_sync(incident_id, payload)

    def publish_sync(self, incident_id: str, payload: dict[str, Any]) -> None:
        with self._lock:
            listeners = list(self._subscribers.get(incident_id, []))
        stale: list[asyncio.Queue] = []
        for queue, loop in listeners:
            if loop.is_closed():
                stale.append(queue)
                continue
            try:
                loop.call_soon_threadsafe(self._put_nowait, queue, payload)
            except RuntimeError:
                stale.append(queue)
        for queue in stale:
            self.unsubscribe(incident_id, queue)

    @staticmethod
    def _put_nowait(queue: asyncio.Queue, payload: dict[str, Any]) -> None:
        try:
            queue.put_nowait(payload)
        except asyncio.QueueFull:
            pass


event_bus = EventBus()
