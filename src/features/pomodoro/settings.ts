import { widgetAppearance } from '@/features/widgets/appearance';

export const pomodoroSettings = {
  enabled: false,
  zoom: 100,
  name: '',
  work: 25,
  shortBreak: 5,
  longBreak: 15,
  rounds: 4,
  autoStart: false,
  sound: true,
  ...widgetAppearance,
};
