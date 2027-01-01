import { test } from "node:test";
import assert from "node:assert/strict";
import {
  seatDistance,
  turnSeat,
} from "../src/components/uses/Desk/Scene/seat.ts";

test("the desk fits portrait, square and landscape views without a jump at square", () => {
  for (const aspect of [390 / 844, 1, 5 / 4, 4 / 3, 1.6, 2]) {
    assert.ok(seatDistance(aspect) * aspect >= 2.38);
  }
  assert.ok(Math.abs(seatDistance(0.999) - seatDistance(1)) < 0.01);
});

test("a short phone drag keeps the desk in sight and repeated turns reach the awards", () => {
  const ratio = 390 / 844;
  const delta = (2 * 100) / 390;
  const seat = { yaw: 0.02, pitch: 0.2 };
  for (const direction of [-1, 1]) {
    const next = turnSeat(seat, direction * delta, 0, ratio);
    assert.ok(Math.abs(next.yaw - seat.yaw) < 0.1);
  }
  let view = seat;
  for (let i = 0; i < 6; i++) view = turnSeat(view, 1.5, 1, ratio);
  assert.ok(view.yaw >= 0.8);
  assert.ok(view.pitch < 0.48);
});
