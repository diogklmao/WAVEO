import { afterEach, expect, it, vi } from "vitest";
import { clearForecastCache, getSpotForecast } from "@/lib/forecast";
import { SPOTS } from "@/lib/spots";

afterEach(() => {
  clearForecastCache();
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

it("distingue as duas horas locais iguais e limita as condições atuais à hora coberta", async () => {
  const first = Date.UTC(2026, 9, 25);
  const hour = 3_600_000;
  const times = [first, first + hour, first + 3 * hour].map((ms) => ms / 1000);
  vi.stubGlobal("fetch", vi.fn(async (input: string) => {
    const url = new URL(input);
    expect(url.searchParams.get("timeformat")).toBe("unixtime");
    const variables = url.searchParams.get("hourly")!.split(",");
    return Response.json({
      hourly: { time: times, ...Object.fromEntries(variables.map((v) => [v, [1, 2, 3]])) },
    });
  }));
  const firstVisit = await getSpotForecast("matosinhos", first);
  expect(firstVisit?.hours.slice(0, 2).map((h) => h.time)).toEqual([
    "2026-10-25T01:00", "2026-10-25T01:00",
  ]);
  expect(firstVisit?.current?.waveHeight).toBe(1);
  const second = await getSpotForecast("matosinhos", first + hour + 1);
  expect(second?.current).toMatchObject({ waveHeight: 2, windSpeed: 2, seaLevelHeight: 2 });
  for (const instant of [first - 1, first + 2 * hour, first + 4 * hour]) {
    const forecast = await getSpotForecast("matosinhos", instant);
    expect(forecast?.current).toBeNull();
    expect(forecast?.score.band).toBe("indisponivel");
    expect(forecast?.tide.available).toBe(false);
  }
});

it("identifica as variáveis que faltam após um pedido marítimo reduzido", async () => {
  vi.stubGlobal("fetch", vi.fn(async (input: string) => {
    const variables = new URL(input).searchParams.get("hourly")!.split(",");
    if (variables.includes("secondary_swell_wave_height")) {
      return Response.json({ reason: "Variable not available" }, { status: 400 });
    }
    return Response.json({
      hourly: { time: [0], ...Object.fromEntries(variables.map((v) => [v, [1]])) },
    });
  }));
  const forecast = await getSpotForecast("matosinhos", 0);
  expect(forecast?.current?.waveHeight).toBe(1);
  expect(forecast?.source.mode).toBe("parcial");
  expect(forecast?.source.unavailable).toContain("Swell secundário");
});

it("trata respostas com horas mas sem medições como indisponíveis", async () => {
  vi.stubEnv("WAVEO_ENABLE_DEMO_DATA", "false");
  vi.stubGlobal("fetch", vi.fn(async () => Response.json({
    hourly: { time: [0], wave_height: [null], wind_speed_10m: [null] },
  })));
  await expect(getSpotForecast("matosinhos", 0)).rejects.toThrow("nenhum fornecedor");
});

it("inclui o Cabedelo no pacote partilhado com a ondulação e a maré ao largo", async () => {
  const index = SPOTS.findIndex((spot) => spot.slug === "bico-do-cabedelo");
  expect(index).toBeGreaterThanOrEqual(0);
  const provider = vi.fn(async (input: string) => {
    const url = new URL(input);
    const vars = url.searchParams.get("hourly")!.split(",");
    const marine = url.pathname.endsWith("/marine");
    const lats = url.searchParams.get("latitude")!.split(",").map(Number);
    const lons = url.searchParams.get("longitude")!.split(",").map(Number);
    expect(lats).toHaveLength(SPOTS.length);
    expect(lons).toHaveLength(SPOTS.length);
    expect([lats[index], lons[index]]).toEqual(marine ? [41.14, -8.7] : [41.1398, -8.6668]);
    if (marine) expect(url.searchParams.get("cell_selection")).toBe("sea");
    return Response.json(lats.map((_, i) => ({
      hourly: { ...Object.fromEntries(vars.map((v) => [v, [i + 1]])), time: [Date.UTC(2026, 11, 11, 12) / 1000] },
    })));
  });
  vi.stubGlobal("fetch", provider);
  const [cabedelo, vizinha] = await Promise.all([
    getSpotForecast("bico-do-cabedelo"), getSpotForecast("espinho"),
  ]);
  expect(cabedelo?.hours[0]).toMatchObject({
    waveHeight: index + 1, windSpeed: index + 1, seaLevelHeight: index + 1,
  });
  expect(vizinha?.hours[0]?.waveHeight).toBe(SPOTS.findIndex((spot) => spot.slug === "espinho") + 1);
  await getSpotForecast("bico-do-cabedelo");
  expect(provider).toHaveBeenCalledTimes(3);
});

it("preserva a última previsão durante uma falha e só depois recorre à demonstração", async () => {
  vi.useFakeTimers();
  const start = Date.UTC(2026, 11, 5, 12);
  vi.setSystemTime(start);
  vi.stubEnv("WAVEO_CACHE_TTL_SECONDS", "60");
  vi.stubEnv("WAVEO_ENABLE_DEMO_DATA", "true");
  const fetchProvider = vi.fn(async () => Response.json({
    hourly: { time: [start / 1000], wave_height: [1.4] },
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

  await vi.advanceTimersByTimeAsync(0);
  vi.setSystemTime(start + 7 * 3_600_000);
  expect((await getSpotForecast("matosinhos"))?.source.mode).toBe("demo");
});

it("responde com a cache expirada enquanto uma única atualização está pendente", async () => {
  vi.useFakeTimers();
  const start = Date.UTC(2026, 11, 5, 12);
  vi.setSystemTime(start);
  vi.stubEnv("WAVEO_CACHE_TTL_SECONDS", "60");
  const payload = (height: number) => Response.json({
    hourly: { time: [start / 1000], wave_height: [height] },
  });
  const provider = vi.fn(async () => payload(1.4));
  vi.stubGlobal("fetch", provider);
  await getSpotForecast("matosinhos");
  const calls = provider.mock.calls.length;
  let release!: () => void;
  const gate = new Promise<void>((done) => { release = done; });
  provider.mockImplementation(async () => { await gate; return payload(2); });
  vi.setSystemTime(start + 61_000);
  const visits = await Promise.all([getSpotForecast("matosinhos"), getSpotForecast("espinho")]);
  expect(visits.every((visit) => visit?.source.stale)).toBe(true);
  expect(provider).toHaveBeenCalledTimes(calls * 2);
  release();
  await vi.advanceTimersByTimeAsync(0);
  const fresh = await getSpotForecast("matosinhos");
  expect(fresh?.current?.waveHeight).toBe(2);
  expect(fresh?.source.stale).toBe(false);
});
