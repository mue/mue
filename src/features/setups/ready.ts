import { SETUP_VERSION, type Setup } from '@mue/widget-kit/setup';

import { unsetFont, type Font } from '@/features/settings/app-settings';

export const MARKETPLACE_WIDGETS = {
  focus: '3e197ac5dce6',
  habit: '9c0b79a8ba0d',
  water: 'd6354530d86f',
  checklist: '8400ee43d6bd',
} as const;

export const READY_NAMES = [
  'stage',
  'quiet',
  'thought',
  'numbers',
  'wall',
  'soft',
  'desk',
  'midnight',
] as const;

export type ReadyName = (typeof READY_NAMES)[number];

const font = (family: string, weight = '400'): Font => {
  return { family, weight, style: 'normal' };
};

type Look = Setup & Required<Pick<Setup, 'widgets'>> & { look: { widgetFont: Font } };

const NO_BOX = { background: 'none' };

const LOOKS: Record<ReadyName, Look> = {
  stage: {
    v: SETUP_VERSION,
    look: {
      widgetFont: font('Montserrat', '500'),
      background: { type: 'photo_pack', brightness: 80, texture: 'vignette' },
    },
    widgets: [
      { type: 'search', place: ['top-left', 16, 16] },
      { type: 'time', place: 'center', settings: { font: font('Montserrat', '700'), zoom: 170 } },
      { type: 'greeting', place: 'center', settings: { zoom: 125 } },
      {
        type: 'custom',
        place: 'center',
        settings: { recipe: MARKETPLACE_WIDGETS.focus, zoom: 125 },
      },
      { type: 'weather', place: ['top-right', 16, 72], settings: { type: 'compact' } },
      { type: 'quote', place: ['bottom', 0, 24], settings: { zoom: 70 } },
      {
        type: 'todo',
        place: ['bottom-right', 16, 16],
        settings: { show: 'button' },
      },
    ],
  },
  quiet: {
    v: SETUP_VERSION,
    look: {
      widgetFont: font('Raleway', '300'),
      theme: 'dark',
      surface: { background: 'glass', opacity: 35, blur: 18, radius: 16, border: 0 },
      background: { type: 'photo_pack', blur: 12, brightness: 85 },
    },
    widgets: [
      { type: 'time', place: 'center', settings: { zoom: 110 } },
      {
        type: 'date',
        place: 'center',
        settings: { type: 'custom' },
      },
      { type: 'weather', place: 'center', settings: { type: 'sentence' } },
      { type: 'search', place: 'center' },
      { type: 'quicklinks', place: 'center', settings: { style: 'card' } },
    ],
  },
  thought: {
    v: SETUP_VERSION,
    look: {
      widgetFont: font('Roboto Slab'),
      background: {
        type: 'colour',
        colour: 'linear-gradient(135deg, #20304f 0%, #7a4b6d 60%, #d98b6a 100%)',
        moving: true,
        texture: 'grain',
        textureAmount: 12,
      },
    },
    widgets: [{ type: 'quote', place: 'center', settings: { zoom: 170 } }],
  },
  numbers: {
    v: SETUP_VERSION,
    look: {
      widgetFont: font('Anton'),
      theme: 'dark',
      textShadow: 'none',
      background: { type: 'colour', colour: '#111111' },
    },
    widgets: [
      { type: 'time', place: 'center', settings: { zoom: 260, seconds: true } },
      { type: 'date', place: 'center', settings: { zoom: 90 } },
    ],
  },
  wall: {
    v: SETUP_VERSION,
    look: {
      widgetFont: font('Roboto Condensed'),
      theme: 'dark',
      surface: { background: 'solid', colour: '#1c2733', opacity: 100, radius: 4 },
      background: {
        type: 'colour',
        colour: 'linear-gradient(160deg, #0f1720 0%, #223447 100%)',
        texture: 'grid',
        textureAmount: 6,
      },
    },
    widgets: [
      {
        type: 'time',
        place: ['top-left', 24, 24],
        settings: { font: font('Unica One'), zoom: 60 },
      },
      { type: 'date', place: ['top', 0, 40], settings: { font: font('Unica One'), zoom: 70 } },
      { type: 'search', place: 'center' },
      {
        type: 'quicklinks',
        place: 'center',
        settings: { style: 'tile', layout: 'grid', gridColumns: '6', tooltip: false },
      },
    ],
  },
  soft: {
    v: SETUP_VERSION,
    look: {
      widgetFont: font('Dosis', '600'),
      theme: 'light',
      textShadow: 'none',
      surface: { background: 'solid', colour: '#fdf6ec', opacity: 95, radius: 32, border: 0 },
      background: {
        type: 'colour',
        colour: 'linear-gradient(135deg, #7d9b84 0%, #a9bfa0 100%)',
      },
      styles: '[data-widget-type="time"] { color: #20352a; }',
    },
    widgets: [
      {
        type: 'time',
        place: 'center',
        settings: { type: 'analogue', numbers: 'numbers', hands: 'bold', round: true, zoom: 130 },
      },
      { type: 'search', place: 'center', settings: { zoom: 120 } },
      { type: 'quicklinks', place: 'center', settings: { style: 'tile' } },
      { type: 'weather', place: ['bottom-right', 24, 24], settings: { forecast: true } },
      {
        type: 'custom',
        place: ['bottom-left', 24, 24],
        settings: { recipe: MARKETPLACE_WIDGETS.habit },
      },
    ],
  },
  desk: {
    v: SETUP_VERSION,
    look: {
      widgetFont: font('JetBrains Mono'),
      surface: { background: 'glass', opacity: 60, blur: 14, radius: 14 },
      background: { type: 'photo_pack', blur: 6, brightness: 70 },
    },
    widgets: [
      { type: 'time', place: 'center', settings: { zoom: 80 } },
      { type: 'search', place: 'center' },
      { type: 'quicklinks', place: 'center' },
      { type: 'weather', place: 'left', settings: { type: 'expanded' } },
      { type: 'custom', place: 'left', settings: { recipe: MARKETPLACE_WIDGETS.checklist } },
      { type: 'custom', place: 'left', settings: { recipe: MARKETPLACE_WIDGETS.water } },
      { type: 'todo', place: 'right' },
      { type: 'notes', place: 'right' },
    ],
  },
  midnight: {
    v: SETUP_VERSION,
    look: {
      widgetFont: font('Source Sans 3', '300'),
      theme: 'dark',
      surface: { ...NO_BOX },
      background: { type: 'photo_pack', filter: 'grayscale', filterAmount: 100, brightness: 45 },
    },
    widgets: [
      { type: 'greeting', place: 'left', settings: { zoom: 90 } },
      { type: 'time', place: 'left', settings: { font: font('Source Sans 3', '200'), zoom: 150 } },
      { type: 'date', place: 'left', settings: { zoom: 80 } },
      { type: 'quicklinks', place: 'left', settings: { style: 'text_only' } },
    ],
  },
};

const inItsFont = (setup: Look): Look => {
  const { family } = setup.look.widgetFont;

  const widgets = setup.widgets.map((widget) => ({
    ...widget,
    settings: { font: { ...unsetFont, family }, ...widget.settings },
  }));

  return { ...setup, widgets };
};

export const READY_SETUPS = Object.fromEntries(
  READY_NAMES.map((name) => [name, inItsFont(LOOKS[name])]),
) as Record<ReadyName, Look>;
