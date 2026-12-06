import { DirectionArrow } from "@/components/ui/CompassDial";
import {
  formatDirectionShort, formatKmh, formatMeters, formatSeconds, tideStageLabel,
} from "@/lib/format";
import type { HourlyForecast, TideState } from "@/lib/types";

export function MetricPills({ current, tide }: { current: HourlyForecast | null; tide: TideState }) {
  const direction = current?.swellDirection;
  const wind = current?.windDirection;
  const metrics = [
    { label: "Altura de onda", value: formatMeters(current?.waveHeight) },
    { label: "Período", value: formatSeconds(current?.swellPeriod ?? current?.wavePeriod) },
    { label: "Swell", bearing: direction, value: formatMeters(current?.swellHeight), note: direction != null ? formatDirectionShort(direction) : "Direção indisponível" },
    { label: "Vento", bearing: wind, value: formatKmh(current?.windSpeed), note: wind != null ? formatDirectionShort(wind) : undefined },
    { label: "Maré", value: tide.available ? formatMeters(tide.height) : "—", note: tide.available ? tideStageLabel(tide.stage) : "Sem dados" },
  ];

  return (
    <dl className="buoy-readings" aria-label="Condições essenciais neste momento">
      {metrics.map(({ label, value, note, bearing }) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}{note && <small>{bearing != null && <DirectionArrow direction={bearing} size={14} />} {note}</small>}</dd>
        </div>
      ))}
    </dl>
  );
}
