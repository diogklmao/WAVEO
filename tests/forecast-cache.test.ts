import { afterEach, expect, it, vi } from "vitest";
import { clearForecastCache, getSpotForecast } from "@/lib/forecast";

afterEach(() => {
  clearForecastCache();
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

it("preserva a última previsão durante uma falha e só depois recorre à demonstração", async () => {
  vi.useFakeTimers();
  const start = Date.UTC(2026, 11, 5, 12);
  vi.setSystemTime(start);
  vi.stubEnv("WAVEO_CACHE_TTL_SECONDS", "60");
  vi.stubEnv("WAVEO_ENABLE_DEMO_DATA", "true");
  const fetchProvider = vi.fn(async () => Response.json({
    hourly: { time: ["2026-12-05T12:00"], wave_height: [1.4] },
  }));
  vi.stubGlobal("fetch", fetchProvider);

  const original = await getSpotForecast("matosinhos");
  expect(original?.current?.waveHeight).toBe(1.4);
  fetchProvider.mockImplementation(async () => new Response(null, { status: 429 }));
  vi.setSystemTime(start + 61_000);
  const stale = await getSpotForecast("matosinhos");
  expect(stale?.current?.waveHeight).toBe(1.4);
  expect(stale?.source).toMatchObject({
    mode: "parcial", stale: true, fetchedAtEpochMs: start,
  });

  vi.setSystemTime(start + 7 * 3_600_000);
  expect((await getSpotForecast("matosinhos"))?.source.mode).toBe("demo");
});
