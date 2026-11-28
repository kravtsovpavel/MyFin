const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib');
const out=path.join(__dirname,'../assets');
function crc32(bytes){let c=0xffffffff;for(const byte of bytes){c^=byte;for(let i=0;i<8;i++)c=(c>>>1)^((c&1)?0xedb88320:0);}return(c^0xffffffff)>>>0;}
function chunk(type,data){const name=Buffer.from(type),size=Buffer.alloc(4),crc=Buffer.alloc(4);size.writeUInt32BE(data.length);crc.writeUInt32BE(crc32(Buffer.concat([name,data])));return Buffer.concat([size,name,data,crc]);}
function rounded(x,y,left,top,width,height,radius){const dx=Math.max(left+radius-x,0,x-(left+width-radius)),dy=Math.max(top+radius-y,0,y-(top+height-radius));return dx*dx+dy*dy<=radius*radius;}
function image(size,roundedBackground){const raw=Buffer.alloc((size*4+1)*size),angle=28*Math.PI/180,cs=Math.cos(angle),sn=Math.sin(angle);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  let mark=0,coverage=0;
  for(let ay=0;ay<4;ay++)for(let ax=0;ax<4;ax++){
   const px=(x+(ax+.5)/4)*512/size,py=(y+(ay+.5)/4)*512/size;
   if(!roundedBackground||rounded(px,py,0,0,512,512,48))coverage++;
   const ox=px-256,oy=py-256,rx=ox*cs+oy*sn,ry=-ox*sn+oy*cs;
   if(rounded(rx,ry,-115,-154,92,308,46)||rounded(rx,ry,23,-154,92,308,46))mark++;
  }
  const i=y*(size*4+1)+1+x*4,blend=mark/16;
  raw[i]=Math.round(32*(1-blend)+142*blend);raw[i+1]=Math.round(37*(1-blend)+168*blend);raw[i+2]=Math.round(44*(1-blend)+232*blend);raw[i+3]=Math.round(coverage/16*255);
 }
 const head=Buffer.alloc(13);head.writeUInt32BE(size,0);head.writeUInt32BE(size,4);head[8]=8;head[9]=6;
 return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',head),chunk('IDAT',zlib.deflateSync(raw)),chunk('IEND',Buffer.alloc(0))]);
}
for(const [name,size,roundedBg] of [['icon-512.png',512,false],['icon-192.png',192,false],['apple-touch-icon.png',180,false],['favicon-32.png',32,true]])fs.writeFileSync(path.join(out,name),image(size,roundedBg));
console.log('Generated original equal-stroke Rhythm icons: 512, 192, 180, 32');
