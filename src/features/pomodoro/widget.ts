import { TimerIcon } from 'lucide-react';

import { pomodoroSettings } from '@/features/pomodoro/settings';
import { appearanceChoices, appearanceSharing } from '@/features/widgets/appearance';
import { defineWidget } from '@/features/widgets/define';

export const pomodoroWidget = defineWidget({
  icon: TimerIcon,
  title: 'pomodoro.settings.title',
  about: 'pomodoro.settings.about',
  category: 'time_weather',
  kind: 'card',
  place: { anchor: 'bottom', x: 0, y: 16 },
  resizableWidth: true,
  choices: appearanceChoices,
  defaults: pomodoroSettings,
  sharing: {
    zoom: 'look',
    name: 'content',
    work: 'look',
    shortBreak: 'look',
    longBreak: 'look',
    rounds: 'look',
    autoStart: 'look',
    sound: 'look',
    ...appearanceSharing,
  },
  ranges: { work: [1, 120], shortBreak: [1, 60], longBreak: [1, 60], rounds: [1, 12] },
  nameOf: ({ name }) => name,
});
