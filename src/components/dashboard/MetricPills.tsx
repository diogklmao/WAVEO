import { DirectionArrow } from "@/components/ui/CompassDial";
import { CountUp } from "@/components/ui/CountUp";
import { formatDirectionShort, tideStageLabel } from "@/lib/format";
import type { HourlyForecast, TideState } from "@/lib/types";

export function MetricPills({ current, tide }: { current: HourlyForecast | null; tide: TideState }) {
  const direction = current?.swellDirection;
  const wind = current?.windDirection;
  const metrics = [
    { label: "Altura de onda", value: <CountUp to={current?.waveHeight} format="meters" /> },
    { label: "Período", value: <CountUp to={current?.swellPeriod ?? current?.wavePeriod} format="seconds" /> },
    { label: "Swell", bearing: direction, value: <CountUp to={current?.swellHeight} format="meters" />, note: direction != null ? formatDirectionShort(direction) : "Direção indisponível" },
    { label: "Vento", bearing: wind, value: <CountUp to={current?.windSpeed} format="kmh" />, note: wind != null ? formatDirectionShort(wind) : undefined },
    { label: "Maré", value: <CountUp to={tide.available ? tide.height : null} format="meters" />, note: tide.available ? tideStageLabel(tide.stage) : "Sem dados" },
  ];

  return (
    <dl data-ocean="panel" className="buoy-readings" aria-label="Condições essenciais neste momento">
      {metrics.map(({ label, value, note, bearing }) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}{note && <small>{bearing != null && <DirectionArrow direction={bearing} size={14} />} {note}</small>}</dd>
        </div>
      ))}
    </dl>
  );
}
