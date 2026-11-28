// Draw a ribbed trefoil as a static print. Redraw only when the frame resizes.
(() => {
  const canvas = document.querySelector('[data-knot]');
  const context = canvas?.getContext('2d');
  if (!context) return;

  const tau = Math.PI * 2;
  const normalize = v => v.map(value => value / Math.hypot(...v));
  const cross = (a, b) => [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0]
  ];
  function spine(t) {
    const radius = 1.48 + .64 * Math.cos(3 * t);
    return [radius * Math.cos(2*t), radius * Math.sin(2*t), .83 * Math.sin(3*t)];
  }
  function rotate([x,y,z]) {
    const h = .94*y - .342*z;
    return [.94*x - .342*h, .342*x + .94*h, .342*y + .94*z];
  }
  function ring(t) {
    const center = spine(t);
    const next = spine(t + .001);
    const tangent = normalize(next.map((v,k) => v-center[k]));
    const axis = normalize(cross(tangent,[0,0,1]));
    const side = cross(tangent,axis);
    return Array.from({length:32}, (_,j) => {
      const a = j*tau/32;
      const normal = axis.map((v,k) => v*Math.cos(a)+side[k]*Math.sin(a));
      return {p:rotate(center.map((v,k) => v+.44*normal[k])), n:rotate(normal)};
    });
  }
  const rings = Array.from({length:420}, (_,i) => ring(i*tau/420));
  const faces = [];
  rings.forEach((row,i) => {
    const next = rings[(i+1)%rings.length];
    row.forEach(({p,n},j) => {
      if (n[2] < -.12) return;
      const k = (j+1)%row.length;
      const points = [p,next[j].p,next[k].p,row[k].p];
      const light = Math.max(0,-.38*n[0]-.62*n[1]+.67*n[2]);
      const coral = (1+Math.cos(i*tau/420-.85))/2;
      const mix = coral**3;
      const hue = (263+mix*124)%360;
      const rib = [0,7,13,-9,-16][i%5];
      const luminance = Math.min(92,29+light*37+rib+Math.max(0,n[2])**9*15);
      faces.push({points, z:points.reduce((sum,v)=>sum+v[2],0), color:`hsl(${hue} 87% ${luminance}%)`});
    });
  });
  faces.sort((a,b)=>a.z-b.z);
  function draw() {
    const box = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1,2);
    canvas.width = Math.round(box.width*dpr);
    canvas.height = Math.round(box.height*dpr);
    const scale = Math.min(canvas.width,canvas.height)*.209;
    context.setTransform(scale,0,0,scale,canvas.width*.50,canvas.height*.48);
    context.lineWidth = .0035;
    for (const {points,color} of faces) {
      context.beginPath();
      points.forEach(([x,y],j) => j ? context.lineTo(x,y) : context.moveTo(x,y));
      context.closePath();
      context.fillStyle = context.strokeStyle = color;
      context.fill();
      context.stroke();
    }
  }
  draw();
  if ('ResizeObserver' in window) new ResizeObserver(draw).observe(canvas.parentElement);
})();
