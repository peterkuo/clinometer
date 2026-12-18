// Original bull's-eye level. Supersample to keep the rim smooth at small sizes.
function pixel(x,y) {
  const r = Math.hypot(x,y);
  if (r > .415) return 0xf5f4ee;
  if (r > .37) return 0x303b31;
  if (r < .082) return 0xfaffe0;
  if (r < .098 || (r > .13 && r < .152)) return 0x303b21;
  if (r > .18 && r < .33 && Math.min(Math.abs(x), Math.abs(y)) < .008) return 0x48542c;
  return 0xcfe571;
}
import { deflateSync, crc32 } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';
function number(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n);
  return b;
}
function chunk(type, data) {
  const input = Buffer.concat([Buffer.from(type), data]);
  return Buffer.concat([number(data.length),input,number(crc32(input))]);
}
mkdirSync('icons',{recursive:true});
for (const n of [180,192,512]) {
  const data = Buffer.alloc((n*3+1)*n);
  for (let y=0;y<n;y++) for (let x=0;x<n;x++) {
    const rgb = [0,0,0];
    for (let i=0;i<4;i++) for (let j=0;j<4;j++) {
      const c = pixel((x+(i+.5)/4)/n-.5, (y+(j+.5)/4)/n-.5);
      for (let k=0;k<3;k++) rgb[k] += (c >>> (16-8*k)) & 255;
    }
    data.set(rgb.map(c=>Math.round(c/16)), y*(n*3+1)+1+x*3);
  }
  const png = Buffer.concat([
    Buffer.from('89504e470d0a1a0a','hex'),
    chunk('IHDR',Buffer.concat([number(n),number(n),Buffer.from([8,2,0,0,0])])),
    chunk('IDAT',deflateSync(data)),chunk('IEND',Buffer.alloc(0))
  ]);
  writeFileSync('icons/app-'+n+'.png',png);
}
