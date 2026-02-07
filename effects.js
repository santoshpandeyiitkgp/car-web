(function(){
  // Lightweight extreme visual bundle: shader + particles + power toggle
  const canvas = document.getElementById('bg-canvas');
  if(!canvas) return;

  const prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const checkbox = document.getElementById('reduceEffects');
  if(checkbox && localStorage.getItem('reduceEffects') === 'true') checkbox.checked = true;

  let running = !(prefersReduced || (checkbox && checkbox.checked));

  // Three.js essentials
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.toneMappingExposure = 1.1;

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1,1,1,-1,0,1);

  // Fullscreen quad with shader
  const uniforms = {
    u_time: { value: 0.0 },
    u_resolution: { value: new THREE.Vector2(window.innerWidth, window.innerHeight) },
    u_mouse: { value: new THREE.Vector2(0.0, 0.0) }
  };

  const frag = `
    precision highp float;
    uniform vec2 u_resolution;
    uniform float u_time;
    uniform vec2 u_mouse;

    // simple 2D noise
    float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453123); }
    float noise(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      float a = hash(i);
      float b = hash(i + vec2(1.0, 0.0));
      float c = hash(i + vec2(0.0, 1.0));
      float d = hash(i + vec2(1.0, 1.0));
      vec2 u = f*f*(3.0-2.0*f);
      return mix(a, b, u.x) + (c - a)*u.y*(1.0 - u.x) + (d - b)*u.x*u.y;
    }

    void main() {
      vec2 uv = gl_FragCoord.xy / u_resolution.xy;
      vec2 p = uv * 3.0;
      float t = u_time * 0.15;
      float n = noise(p + vec2(t, t*0.5));
      float bands = sin((uv.y + n*0.2 + sin(u_time*0.2)*0.02) * 40.0);
      vec3 color = mix(vec3(0.02,0.01,0.05), vec3(0.02,0.06,0.12), uv.y);
      color += 0.5 * vec3(0.2, 0.03, 0.4) * pow(abs(bands), 1.5);

      // mouse glow
      vec2 m = u_mouse / u_resolution;
      float d = length(uv - m);
      color += vec3(0.5, 0.2, 0.6) * exp(-d*18.0)*(0.4 + 0.6*abs(sin(u_time*0.5)));

      gl_FragColor = vec4(color, 1.0);
    }
  `;

  const quad = new THREE.Mesh(
    new THREE.PlaneGeometry(2,2),
    new THREE.ShaderMaterial({
      uniforms,
      fragmentShader: frag,
      depthTest: false,
      depthWrite: false
    })
  );
  scene.add(quad);

  // Particle cloud
  const particleCount = 3000; // tuned for balance
  const positions = new Float32Array(particleCount * 3);
  const colors = new Float32Array(particleCount * 3);
  for(let i=0;i<particleCount;i++){
    const phi = Math.acos(2*Math.random()-1);
    const theta = 2*Math.PI*Math.random();
    const r = 200 + Math.random()*600;
    positions[i*3+0] = Math.cos(theta)*Math.sin(phi) * r;
    positions[i*3+1] = Math.sin(theta)*Math.sin(phi) * r * 0.25;
    positions[i*3+2] = Math.cos(phi) * r - 400;

    colors[i*3+0] = 0.0 + Math.random()*0.6; // blueish palette
    colors[i*3+1] = 0.5 + Math.random()*0.3;
    colors[i*3+2] = 0.6 + Math.random()*0.4;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const mat = new THREE.PointsMaterial({ size: 6, vertexColors: true, transparent: true, opacity: 0.85, sizeAttenuation: true });
  const particles = new THREE.Points(geo, mat);
  particles.position.z = -500;
  scene.add(particles);

  // Mouse interaction
  const mouse = new THREE.Vector2(-9999, -9999);
  window.addEventListener('mousemove', (e) => {
    mouse.set(e.clientX, window.innerHeight - e.clientY);
  });

  window.addEventListener('resize', onResize);
  function onResize(){
    const w = window.innerWidth, h = window.innerHeight;
    renderer.setSize(w,h);
    uniforms.u_resolution.value.set(w,h);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  }

  let last = performance.now();
  let rafId = null;

  function animate(t){
    const now = t * 0.001; // seconds
    uniforms.u_time.value = now;
    // subtle particle motion
    particles.rotation.y = now * 0.05;
    particles.rotation.x = Math.sin(now * 0.12) * 0.02;

    // nudge particles with mouse
    const positions = geo.attributes.position.array;
    const mx = (mouse.x / (window.innerWidth || 1) - 0.5) * 2.0;
    const my = (mouse.y / (window.innerHeight || 1) - 0.5) * 2.0;

    for(let i=0; i<particleCount; i+=12){ // sparse influence for perf
      const ix = i*3;
      positions[ix+0] += (mx*30 - positions[ix+0])*0.002;
      positions[ix+1] += (my*20 - positions[ix+1])*0.002;
    }
    geo.attributes.position.needsUpdate = true;

    renderer.render(scene, camera);
    rafId = requestAnimationFrame(animate);
  }

  function start() {
    if(rafId) return;
    running = true;
    rafId = requestAnimationFrame(animate);
    canvas.style.opacity = 1;
  }
  function stop() {
    if(rafId) cancelAnimationFrame(rafId);
    rafId = null;
    running = false;
    canvas.style.opacity = 0.0;
  }

  // Toggle handler
  if(checkbox){
    checkbox.addEventListener('change', ()=>{
      const reduce = checkbox.checked;
      localStorage.setItem('reduceEffects', reduce ? 'true' : 'false');
      if(reduce) stop(); else start();
    });
  }

  // Respect prefers-reduced-motion initially
  if(prefersReduced || (checkbox && checkbox.checked)) {
    stop();
  } else start();

  // tidy on page unload
  window.addEventListener('beforeunload', ()=>{
    if(rafId) cancelAnimationFrame(rafId);
    renderer.dispose();
  });

  // expose some debug on window for manual control
  window.__TERMINAL_VISUALS = { start, stop };
})();
