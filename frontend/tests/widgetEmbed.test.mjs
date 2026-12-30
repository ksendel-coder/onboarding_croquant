import assert from "node:assert/strict";
import test from "node:test";
import { makeWidgetEmbed } from "../src/Utils/widgetEmbed.ts";

const config = {
  scriptUrl: "https://studio.example.com/onboarding-widget.js",
  apiUrl: "https://studio.example.com/v1",
  appKey: "pk_first",
};

test("generates an ES module with the widget import and the API URL", () => {
  const embed = makeWidgetEmbed(config);

  assert.ok(embed.startsWith('<script type="module">'));
  assert.ok(embed.includes(`import { mountOnboardingWidget } from "${config.scriptUrl}";`));
  assert.ok(embed.includes("  mountOnboardingWidget({"));
  assert.ok(embed.includes(`apiUrl: "${config.apiUrl}"`));
  assert.ok(embed.endsWith("</script>"));
});

test("requires a nonblank public key", () => {
  for (const appKey of ["", "   "]) {
    assert.throws(() => makeWidgetEmbed({ ...config, appKey }), /публичный ключ/);
  }
});

test("rejects invalid widget and API URLs", () => {
  for (const field of ["scriptUrl", "apiUrl"]) {
    for (const url of ["invalid URL", "/v1", "ftp://studio.example.com", "https://user:pass@studio.example.com"]) {
      assert.throws(() => makeWidgetEmbed({ ...config, [field]: url }), /абсолютные URL/);
    }
  }
});

test("uses only the current application's key when switching applications", () => {
  const secondApp = { ...config, appKey: "pk_second" };

  for (const [selected, other] of [[config, secondApp], [secondApp, config], [config, secondApp]]) {
    const embed = makeWidgetEmbed(selected);
    assert.ok(embed.includes(`appKey: "${selected.appKey}"`));
    assert.ok(!embed.includes(other.appKey));
  }
});
