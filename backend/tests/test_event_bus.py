"""Thread-safe in-process event bus tests."""

import asyncio

from app.services.event_bus import EventBus


def test_sync_publish_from_worker_thread_reaches_sse_queue() -> None:
    async def exercise_bus() -> None:
        bus = EventBus()
        queue = bus.subscribe("INC-EVENT01")
        await asyncio.to_thread(
            bus.publish_sync, "INC-EVENT01", {"event": "step-updated"}
        )
        payload = await asyncio.wait_for(queue.get(), timeout=1)
        assert payload == {"event": "step-updated"}
        bus.unsubscribe("INC-EVENT01", queue)

    asyncio.run(exercise_bus())
