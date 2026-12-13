function loopMotion(canvas,refined) {
  const c=canvas.getContext('2d');
  const {cos,sin,PI}=Math, tau=PI*2, left=67, span=826;
  const duration=4, ink='#091e31', gold='#ffce65', paper='#f4fffd';
  const clamp=x=>Math.min(1,Math.max(0,x));
  const smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
  const heightAt=u=>.5+(1.15+.2*u)*(1+cos(tau*u));
  const level=u=>403-heightAt(u)*63;
  const xAt=u=>left+span*u;
  function label(str,x,y,size,color,align='center',weight=650,mono=false) {
    c.fillStyle=color;
    c.textAlign=align; c.textBaseline='middle';
    c.font=weight+' '+size+'px '+(mono?'Menlo, "Courier New", monospace':'"Helvetica Neue", Arial, sans-serif');
    c.fillText(str,x,y);
  }
  function line(x,y,x2,y2,col,width=2) {
    c.beginPath(); c.moveTo(x,y); c.lineTo(x2,y2);
    c.strokeStyle=col; c.lineWidth=width; c.stroke();
  }
  function dot(x,y,r,col) {
    c.beginPath(); c.arc(x,y,r,0,tau);
    c.fillStyle=col; c.fill();
  }
  function trace(end,depth=0,time=0) {
    c.beginPath();
    const n=Math.ceil(180*end);
    for(let i=0;i<=n;i++) {
      const u=n?i*end/n:0;
      c.lineTo(xAt(u),level(u)+depth+(depth?8*sin(u*17+depth*.045-time*2):0));
    }
  }
  function stamp(minutes) {
    return String(Math.floor(minutes/60)).padStart(2,'0')+':'+String(minutes%60).padStart(2,'0');
  }
  function dial(x,y,u) {
    c.save(); c.translate(x,y);
    c.rotate(u*PI*.65);
    dot(0,0,21,gold);
    for(let j=0;j<12;j++) {
      line(0,31,0,39,gold,6); c.rotate(PI/6);
    }
    c.restore();
    c.save(); c.beginPath(); c.arc(x,y,23,0,tau); c.clip();
    dot(x-9+u*55,y-9,21,ink);
    c.restore();
  }
  function draft(u) {
    c.fillStyle='#122339'; c.fillRect(0,0,960,540);
    label('TIDE',58,87,82,paper,'left',700);
    label(stamp(Math.round(720*u)),904,87,68,paper,'right',600,true);
    line(left,444,xAt(1),444,'#687a90',3);
    const steps=4;
    for(let i=0;i<steps;i++) {
      const a=i/steps,b=(i+1)/steps;
      const v=clamp((u-a)*steps);
      if (v>0) line(xAt(a),level(a),xAt(a+(b-a)*v),level(a)*(1-v)+level(b)*v,'#469dfc',8);
    }
    for(let i=0;i<=12;i++) label(stamp(i*60),xAt(i/12),479,28,'#a4b7d1','center',400,true);
  }
  function final(time,u) {
    const bg=c.createLinearGradient(0,0,0,540);
    bg.addColorStop(0,'#081b2f'); bg.addColorStop(1,'#113e50');
    c.fillStyle=bg; c.fillRect(0,0,960,540);
    c.lineCap='round'; c.lineJoin='round';
    label('TIDE',55,91,102,paper,'left',800);
    label(stamp(Math.round(720*u)),901,92,83,paper,'right',700,true);
    dial(578,87,u);
    line(left,158,xAt(1),158,'#39606d',2);
    for(let j=0;j<=12;j++) {
      const x=xAt(j/12);
      if(j%3===0) {
        c.setLineDash([4,11]); line(x,181,x,430,'#5685927d',2); c.setLineDash([]);
      }
      line(x,432,x,j%3===0?450:440,j%3===0?'#c9e7e8':'#6d98a4',3);
    }
    for(let j=0;j<5;j++) label(stamp(j*180),xAt(j/4),487,36,'#cfe7e8',j===0?'left':j===4?'right':'center',600,true);
    // Ghost curve remains visible ahead of the moving time cursor.
    trace(1); c.strokeStyle='#518698'; c.lineWidth=5; c.stroke();
    const x=xAt(u), y=level(u);
    c.save();
    trace(u); c.lineTo(x,430); c.lineTo(left,430); c.closePath(); c.clip();
    const fill=c.createLinearGradient(0,200,0,436);
    fill.addColorStop(0,'#1adec4'); fill.addColorStop(.56,'#0989a9'); fill.addColorStop(1,'#0b546f');
    c.fillStyle=fill; c.fillRect(0,180,960,260);
    for(let j=1;j<9;j++) {
      trace(1,j*29,time); c.strokeStyle='#bdfdfb50'; c.lineWidth=2.5; c.stroke();
    }
    for(let i=0;i<87;i++) {
      const px=left+(i*139+time*12)%span,py=233+(i*157)%198;
      line(px,py,px+4+i%9,py,'#dafeff44',2);
    }
    c.restore();
    trace(u); c.strokeStyle='#6cfff0'; c.lineWidth=8; c.stroke();
    line(left,430,xAt(1),430,'#77a7ad',2);
    // Keep each annotation on the less crowded side of the curve.
    c.globalAlpha=smooth((u-.16)/.13);
    label('2.8 m',left+15,level(0)+65,42,paper,'left',700);
    dot(left,level(0),9,paper);
    c.globalAlpha=smooth((u-.57)/.1);
    label('0.5 m',480,level(.5)-65,46,paper,'center',700);
    dot(480,level(.5),10,paper);
    c.globalAlpha=1;
    const below=heightAt(u)>1.72;
    const alpha=smooth((Math.abs(heightAt(u)-1.72)-.02)/.26);
    c.globalAlpha=alpha;
    const cx=Math.min(817,Math.max(142,x));
    const cy=y+(below?70:-71);
    c.fillStyle=gold; c.beginPath();
    c.moveTo(cx-52,cy-31); c.arc(cx+52,cy,31,-PI/2,PI/2);
    c.arc(cx-52,cy,31,PI/2,1.5*PI); c.closePath(); c.fill();
    label(heightAt(u).toFixed(1)+' m',cx,cy+2,43,ink,'center',800);
    c.globalAlpha=1;
    dot(x,y,24+4*sin(time*tau),'#ffdc7d49');
    dot(x,y,16,ink); dot(x,y,11,gold);
  }
  return (elapsed,angle,playing)=>{
    const time=playing?elapsed%duration:duration;
    // Short lead-in, smooth traversal, then a 700 ms hold for reading the two extremes.
    const u=smooth((time-.14)/3.16);
    c.setTransform(canvas.width/960,0,0,canvas.height/540,0,0);
    if (refined) final(time,u); else draft(u);
  };
}
