import {
  WiCloud,
  WiCloudy,
  WiDayCloudy,
  WiDayShowers,
  WiDaySunny,
  WiFog,
  WiNightClear,
  WiNightCloudy,
  WiNightShowers,
  WiRain,
  WiSnow,
  WiThunderstorm,
} from 'react-icons/wi';
import type { IconType } from 'react-icons';

const icons: Record<string, IconType> = {
  '01d': WiDaySunny,
  '01n': WiNightClear,
  '02d': WiDayCloudy,
  '02n': WiNightCloudy,
  '03d': WiCloud,
  '03n': WiCloud,
  '04d': WiCloudy,
  '04n': WiCloudy,
  '09d': WiDayShowers,
  '09n': WiNightShowers,
  '10d': WiRain,
  '10n': WiRain,
  '11d': WiThunderstorm,
  '11n': WiThunderstorm,
  '13d': WiSnow,
  '13n': WiSnow,
  '50d': WiFog,
  '50n': WiFog,
};

export function WeatherIcon({ name, className }: { name: string; className?: string }) {
  const Icon = icons[name];
  return Icon ? <Icon className={className} /> : null;
}
