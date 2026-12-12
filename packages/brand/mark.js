// Paketnummer: Versandetikett mit drei QR-Ecken, absichtlich kein gültiger Code.
export const BRAND = { waldgruen: '#002E22', creme: '#FCF3E5', ocker: '#F8A512', dunkelgruen: '#002E22' };
const sheet = { x: 190, y: 230, w: 644, h: 598, r: 68 };
const fold = { x: 690, y: 230, w: 144, h: 128 };
const squares = [[264,316],[538,316],[264,568]];
const accent = { x: 690, y: 698, w: 64, h: 64, r: 6 };
const box = (x,y,w,h,r,fill) => `  <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"/>`;
const outline = `M258 230H690L834 358V760A68 68 0 0 1 766 828H258A68 68 0 0 1 190 760V298A68 68 0 0 1 258 230Z`;
const highlight = `M690 230L834 358H738A48 48 0 0 1 690 310Z`;

export function markSvg(){
  const { waldgruen, creme, ocker } = BRAND;
  return [
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" role="img" aria-label="Paketnummer">',
    box(0,0,1024,1024,170,waldgruen),
    `  <path fill="${creme}" d="${outline}"/>`,
    ...squares.flatMap(([x,y])=>[box(x,y,196,196,12,waldgruen),box(x+46,y+46,104,104,0,creme)]),
    box(accent.x,accent.y,accent.w,accent.h,accent.r,ocker),
    `  <path fill="${ocker}" d="${highlight}"/>`,
    '</svg>', ''
  ].join('\n');
}
function inside(x,y,r){
  if(x<r.x || x>=r.x+r.w || y<r.y || y>=r.y+r.h)return false;
  const dx=Math.max(r.x+r.r-x, x-(r.x+r.w-r.r), 0);
  const dy=Math.max(r.y+r.r-y, y-(r.y+r.h-r.r), 0);
  return dx*dx+dy*dy<=r.r*r.r;
}
export function markColourAt(x,y){
  const {waldgruen,creme,ocker}=BRAND;
  if(!inside(x,y,sheet))return waldgruen;
  if(x>=fold.x && y<fold.y+fold.h){
    if(x>fold.x+(y-fold.y)*fold.w/fold.h)return waldgruen;
    if(inside(x,y,{x:fold.x,y:fold.y-48,w:fold.w+48,h:fold.h+48,r:48}))return ocker;
  }
  for(const [sx,sy] of squares){
    if(inside(x,y,{x:sx,y:sy,w:196,h:196,r:12}))
      return inside(x,y,{x:sx+46,y:sy+46,w:104,h:104,r:0}) ? creme : waldgruen;
  }
  return inside(x,y,accent) ? ocker : creme;
}
