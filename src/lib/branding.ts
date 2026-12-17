export type EventBrand = {
  accent: string;
  background: string;
  font: 'sans' | 'serif';
  headline: string;
  description: string;
  logo: string;
  cover: string;
};
export const defaultBrand = (): EventBrand => ({
  accent: '#245766', background: '#edf4f6', font: 'sans',
  headline: 'Ideas que conectan. Decisiones que transforman.',
  description: 'Un espacio para compartir conocimiento, experiencias y nuevas perspectivas.',
  logo: '', cover: '',
});
// Se escoge el texto con mayor contraste para cualquier color hexadecimal del selector.
export function readableText(hex: string): '#ffffff' | '#172b35' {
  if (!/^#[a-f\d]{6}$/i.test(hex)) return '#172b35';
  const rgb = [1,3,5].map(i => parseInt(hex.slice(i,i+2),16) / 255)
    .map(v => v <= 0.04045 ? v / 12.92 : ((v+0.055)/1.055)**2.4);
  const luminance = rgb[0]*0.2126 + rgb[1]*0.7152 + rgb[2]*0.0722;
  const dark = 0.0229;
  return 1.05/(luminance+0.05) >= (luminance+0.05)/(dark+0.05) ? '#ffffff' : '#172b35';
}
export function validateImage(file: Pick<File, 'type' | 'size'>): string | null {
  if (!['image/png','image/jpeg','image/webp'].includes(file.type)) return 'Selecciona una imagen PNG, JPG o WebP.';
  if (file.size > 2*1024*1024) return 'La imagen debe ocupar como máximo 2 MB.';
  return null;
}
