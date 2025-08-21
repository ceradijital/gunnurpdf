// src/utils/registerFont.ts

import { Font } from '@react-pdf/renderer';
import RobotoFont from '../assets/Roboto-Regular.ttf';

export const registerFonts = () => {
  // Fontun daha önce kaydedilip edilmediğini kontrol edebiliriz
  // ancak genellikle uygulama başında bir kez çağırmak yeterlidir.
  Font.register({
    family: 'Roboto',
    src: RobotoFont,
  });
};