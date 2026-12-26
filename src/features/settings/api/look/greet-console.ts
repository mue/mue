import { VERSION } from '@/config/constants';

export const greetConsole = () => {
  console.log(
    `%cMue ${VERSION}%c\nThank you for using Mue! The code is on https://github.com/mue/mue\nFeedback: hello@muetab.com`,
    'font-size: 20px; font-weight: 700',
    '',
  );
};
