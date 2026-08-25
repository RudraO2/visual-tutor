export const WIDGET_HEX = {
  indigo: '#3b5bdb',
  teal: '#0ea5a5',
  amber: '#d97706',
  rose: '#e11d48',
};

export function widgetColorHex(color) {
  return WIDGET_HEX[color] || WIDGET_HEX.indigo;
}
