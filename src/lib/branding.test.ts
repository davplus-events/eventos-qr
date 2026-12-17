import { it, expect } from 'vitest';
import { defaultBrand, readableText, validateImage } from './branding';
it('crea identidades independientes para cada evento', () => {
 const a=defaultBrand(), b=defaultBrand();
 a.accent='#ff0000';
 expect(b.accent).toBe('#245766');
});
it('elige texto oscuro en fondos claros y blanco en fondos oscuros', () => {
 expect(readableText('#ffffff')).toBe('#172b35');
 expect(readableText('#000000')).toBe('#ffffff');
 expect(readableText('#245766')).toBe('#ffffff');
});
it('limita imágenes al formato y tamaño permitidos', () => {
 expect(validateImage({type:'image/png',size:2*1024*1024})).toBeNull();
 expect(validateImage({type:'image/svg+xml',size:100})).toBeTruthy();
 expect(validateImage({type:'image/png',size:2*1024*1024+1})).toBeTruthy();
});
