import assert from "node:assert/strict";
import test from "node:test";
import { DEFAULT_TOUR_SETTINGS, validateAndSerializeTourSettings } from "../src/Types/tour.ts";

test("serializes localized seconds and audience settings for the API", () => {
  const result = validateAndSerializeTourSettings({
    ...DEFAULT_TOUR_SETTINGS,
    targetPath: " /widget-test ",
    triggerType: "delay",
    delaySecs: "1,25",
    showOnce: false,
    maxShows: "3",
    onlyNew: true,
  });

  assert.deepEqual(result, {
    target_path: "/widget-test",
    trigger_type: "delay",
    trigger_config: { delay_ms: 1250 },
    audience_show_once: false,
    audience_max_shows: 3,
    audience_only_new: true,
  });
});

test("validates launch paths, trigger ranges and audience limits", () => {
  const cases = [
    [{ targetPath: "//example.com" }, /Путь должен начинаться/],
    [{ targetPath: "/widget-test?preview=true" }, /Путь должен начинаться/],
    [{ triggerType: "delay", delaySecs: "600,001" }, /Задержка/],
    [{ triggerType: "scroll_depth", scrollDepth: "101" }, /Прокрутка/],
    [{ triggerType: "inactivity", inactivitySecs: "1.5" }, /Бездействие/],
    [{ maxShows: "-1" }, /Максимум показов/],
  ];

  for (const [changes, error] of cases) {
    assert.throws(() => validateAndSerializeTourSettings({ ...DEFAULT_TOUR_SETTINGS, ...changes }), error);
  }
});

test("ignores inactive trigger fields when switching to manual launch", () => {
  const result = validateAndSerializeTourSettings({
    ...DEFAULT_TOUR_SETTINGS,
    triggerType: "manual",
    delaySecs: "invalid",
    scrollDepth: "101",
  });

  assert.equal(result.trigger_type, "manual");
  assert.deepEqual(result.trigger_config, {});
});
