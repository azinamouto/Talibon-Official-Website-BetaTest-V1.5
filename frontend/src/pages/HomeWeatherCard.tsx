import { CloudRain, Droplets, MapPin, Wind } from "lucide-react";
import s from "./HomeSections.module.css";

type WeatherReadings = {
  temperatureC?: number;
  humidity?: number;
  windKmh?: number;
  hourly?: { time: string; temperatureC: number }[];
};

export default function HomeWeatherCard({ temperatureC, humidity, windKmh, hourly }: WeatherReadings) {
  const hours = hourly?.slice(0, 4) ?? Array.from({ length: 4 }, () => ({ time: "—", temperatureC: undefined }));
  return <article className={s.conditions} aria-label="Talibon weather">
    <div className={s.weatherCurrent}>
      <CloudRain size={48} aria-hidden="true" />
      <div><strong className={s.temperature}>{temperatureC === undefined ? "—°C" : Math.round(temperatureC) + "°C"}</strong>
        <p className={s.weatherSummary}>{temperatureC === undefined ? "Weather unavailable" : "Current temperature"}</p>
        <p className={s.weatherPlace}><MapPin size={12} aria-hidden="true" />Talibon, Bohol</p>
      </div>
    </div>
    <div className={s.readings}>
      <span><Droplets size={15} aria-hidden="true" />{humidity === undefined ? "—" : humidity + "%"}<span className="sr-only"> humidity{humidity === undefined ? " unavailable" : ""}</span></span>
      <span><Wind size={15} aria-hidden="true" />{windKmh === undefined ? "— km/h" : windKmh + " km/h"}<span className="sr-only"> wind{windKmh === undefined ? " unavailable" : ""}</span></span>
    </div>
    <ul className={s.hourlyForecast} aria-label={hourly?.length ? "Hourly forecast" : "Hourly forecast unavailable"}>
      {hours.map((hour, index) => <li key={index}><time>{hour.time}</time><CloudRain size={18} aria-hidden="true" /><strong>{hour.temperatureC === undefined ? "—" : Math.round(hour.temperatureC) + "°"}</strong></li>)}
    </ul>
  </article>;
}
