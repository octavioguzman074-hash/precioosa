// =============================================
//  GALAXIA DE RECUERDOS — app.js
//  Three.js r128 | Fotos + Videos PERMANENTES
// =============================================

(function () {

  // Loading Screen
  var loadingEl = document.createElement('div');
  loadingEl.id = 'loading';
  loadingEl.innerHTML = '<div id="loading-ring"></div><p>Iniciando galaxia…</p>';
  document.body.appendChild(loadingEl);

  // Scene Setup
  var canvas = document.getElementById('canvas');
  var W = function() { return window.innerWidth; };
  var H = function() { return window.innerHeight; };

  var renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: false });
  renderer.setSize(W(), H());
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setClearColor(0x08080f, 1);

  var scene = new THREE.Scene();
  var camera = new THREE.PerspectiveCamera(55, W() / H(), 0.1, 3000);
  camera.position.set(0, 50, 200);
  camera.lookAt(0, 0, 0);

  // Camera Orbit State
  var cam = {
    theta: 0, phi: Math.PI / 3, r: 200,
    tTheta: 0, tPhi: Math.PI / 3, tR: 200,
    lerp: 0.07
  };

  function camPos() {
    return new THREE.Vector3(
      cam.r * Math.sin(cam.phi) * Math.sin(cam.theta),
      cam.r * Math.cos(cam.phi),
      cam.r * Math.sin(cam.phi) * Math.cos(cam.theta)
    );
  }

  scene.fog = new THREE.FogExp2(0x08080f, 0.0018);

  // Stars
  function makeStars(count, spread, size, opacity) {
    var geo = new THREE.BufferGeometry();
    var pos = new Float32Array(count * 3);
    for (var i = 0; i < count * 3; i++) pos[i] = (Math.random() - 0.5) * spread;
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    var mat = new THREE.PointsMaterial({ color: 0xffffff, size: size, transparent: true, opacity: opacity, sizeAttenuation: true });
    return new THREE.Points(geo, mat);
  }
  var stars1 = makeStars(2000, 1200, 1.2, 0.8);
  var stars2 = makeStars(1000, 800, 0.5, 0.4);
  scene.add(stars1, stars2);

  // Nebula
  function makeNebula(color, count, spread, height) {
    var geo = new THREE.BufferGeometry();
    var pos = new Float32Array(count * 3);
    for (var i = 0; i < count; i++) {
      var a = Math.random() * Math.PI * 2;
      var r = Math.random() * spread;
      pos[i * 3]     = Math.cos(a) * r + (Math.random() - 0.5) * 60;
      pos[i * 3 + 1] = (Math.random() - 0.5) * height;
      pos[i * 3 + 2] = Math.sin(a) * r + (Math.random() - 0.5) * 60;
    }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    var mat = new THREE.PointsMaterial({ color: color, size: 2.5, transparent: true, opacity: 0.18, sizeAttenuation: true });
    return new THREE.Points(geo, mat);
  }
  scene.add(makeNebula(0xff4f8b, 400, 220, 80));
  scene.add(makeNebula(0xa855f7, 350, 180, 60));
  scene.add(makeNebula(0x3b82f6, 300, 150, 50));

  // Central Core
  var coreGroup = new THREE.Group();
  scene.add(coreGroup);

  var coreMesh = new THREE.Mesh(
    new THREE.SphereGeometry(9, 48, 48),
    new THREE.MeshBasicMaterial({ color: 0xff3375 })
  );
  coreGroup.add(coreMesh);

  for (var ri = 0; ri < 3; ri++) {
    var ring = new THREE.Mesh(
      new THREE.RingGeometry(10 + ri * 5, 11 + ri * 5, 64),
      new THREE.MeshBasicMaterial({ color: 0xff4f8b, side: THREE.DoubleSide, transparent: true, opacity: 0.15 - ri * 0.04 })
    );
    ring.userData.ringIdx = ri;
    coreGroup.add(ring);
  }


  // ── GLOW HOVER SPRITE ─────────────────────────
  var glowCanvas = document.createElement('canvas');
  glowCanvas.width = glowCanvas.height = 128;
  var glowCtx = glowCanvas.getContext('2d');
  var glowGrad = glowCtx.createRadialGradient(64,64,0, 64,64,64);
  glowGrad.addColorStop(0,   'rgba(255,79,139,0.9)');
  glowGrad.addColorStop(0.4, 'rgba(255,79,139,0.3)');
  glowGrad.addColorStop(1,   'rgba(255,79,139,0.0)');
  glowCtx.fillStyle = glowGrad;
  glowCtx.fillRect(0,0,128,128);
  var glowTex = new THREE.CanvasTexture(glowCanvas);
  var glowSprite = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTex, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending
  }));
  glowSprite.scale.set(38, 28, 1);
  scene.add(glowSprite);
  glowSprite.visible = false;

  // ── ÓRBITAS DINÁMICAS ─────────────────────────
  // Se generan automáticamente según cuántos archivos permanentes haya.
  // BASE: 4 órbitas. Si el total de items permanentes supera 28,
  // se añaden órbitas extra de 20 en 20 unidades hasta cubrir todos.
  var BASE_RING_RADII = [60, 90, 120, 155];

  function buildRingRadii(totalItems) {
    var radii = BASE_RING_RADII.slice();
    // Capacidad estimada: totalItems / items por órbita ≈ totalItems / 7
    var neededOrbits = Math.ceil(totalItems / 7);
    var lastR = radii[radii.length - 1];
    while (radii.length < neededOrbits) {
      lastR += 25;
      radii.push(lastR);
    }
    return radii;
  }

  // ── ARCHIVOS PERMANENTES ──────────────────────
  // Edita estas listas para agregar / quitar fotos y videos.
  // La ruta es RELATIVA al index.html (carpeta del proyecto).
  var PERMANENT_PHOTOS = [
    { src: 'fotos/foto1.jpeg',   label: 'Eres increible , recuerdalo siempre 😍',  date: 'A veces el día a día nos hace olvidar lo valiosos que somos, pero yo estoy aquí para recordártelo cada que haga falta. Tu fuerza, tu forma de ver la vida y ese brillo que tienes te hacen única; nunca dejes de creer en todo lo que eres capaz de lograr' },
    { src: 'fotos/foto3.jpeg',   label: 'Estoy muy orgulloso de ti 💓',  date: 'He visto de cerca tu esfuerzo y las ganas que le pones a todo lo que haces. No solo admiro tus éxitos, sino también la valentía con la que enfrentas los retos. Eres un ejemplo para mí y me hace inmensamente feliz caminar a tu lado.' },
    { src: 'fotos/foto4.jpeg',   label: 'Te amo Mucho Mi niña Preciosa 😘 ',  date: 'Cada día que paso contigo me doy cuenta de que me gustas mucho más que el anterior. Eres mi lugar seguro y la razón de mis mejores sonrisas. Gracias por dejarme quererte de esta manera tan bonita y por ser el centro de mi mundo.' },
    { src: 'fotos/foto5.jpeg',   label: 'Una chulada de Mujer 💖 ',  date: 'No solo es lo que veo por fuera, que es perfecto, sino toda la luz que llevas dentro. Tienes una esencia que llena cualquier lugar y una forma de ser que me tiene totalmente cautivado. Eres, en toda la extensión de la palabra, una mujer espectacular.' },
    { src: 'fotos/foto6.jpeg',   label: 'Eres muy importante para mi 💞',  date: 'Mi vida cambió para mejor desde que llegaste. Te has vuelto mi prioridad, mi confidente y esa persona con la que quiero compartir cada pequeña victoria y cada momento de paz. No te imaginas cuánto valoro tenerte conmigo.' },
    { src: 'fotos/foto 7.jpeg',  label: 'Esta salio chistosa 😅',  date: 'Porque la vida no siempre tiene que ser perfecta, pero con risas es mucho mejor. Me encanta que podamos ser nosotros mismos, bromear y guardar estos momentos que, aunque nos den risa, son los que más se quedan grabados en el alma.' },
    { src: 'fotos/foto 8.jpeg',  label: 'Gracias por Existir 💗',  date: 'A veces me quedo pensando en lo afortunado que soy de que el destino nos haya cruzado. Gracias por ser tú, por tu paciencia, por tu cariño y por hacer que mi mundo sea un lugar mucho más brillante y feliz.' },
    { src: 'fotos/fondo.jpeg',   label: 'Recuerda eres una Mujer Maravillosa ❣️',       date: 'Si alguna vez te sientes pequeña, vuelve aquí y lee esto: eres magia, eres inteligente, eres fuerte y tienes un corazón que no te cabe en el pecho. Nunca permitas que nada ni nadie te haga dudar de lo increíble que eres.' }
  ];

  var PERMANENT_VIDEOS = [
     { src: 'videos/1.mp4', label: 'Los mejores momentos son a tu lado 💞❣️', date: 'Podríamos no estar haciendo nada especial y aun así sería el mejor plan del mundo solo porque estás tú. Cada segundo que guardo en video es un tesoro porque tú haces que lo ordinario se vuelva extraordinario.' },
    { src: 'videos/2.mp4', label: 'No olvides cuidarte mucho mi niña 💖💗', date: 'Eres mi tesoro más grande y me importa todo lo que te pase. Por favor, prométeme que te vas a cuidar, que vas a descansar y que siempre te vas a querer tanto como yo te quiero a ti. Tu bienestar es mi felicidad.' },
    { src: 'videos/3.mp4', label: 'Disfruto cada momento contigo 😍😘', date: 'No hay nada que me llene más que escucharte hablar, ver tus gestos y compartir risas. El tiempo vuela cuando estamos juntos, y mi único deseo es que sigamos acumulando recuerdos así de lindos por muchísimo tiempo más.' },
    { src: 'videos/4.mp4', label: 'Te extraño antes de verte y despues 😘💖', date: 'Es increíble cómo, incluso antes de despedirnos, ya estoy contando las horas para volver a tenerte cerca. Llenas mis espacios de una forma tan especial que, cuando no estás, todo se siente un poquito vacío hasta que regresas.' },
  ];

  var TOTAL_PERMANENT = PERMANENT_PHOTOS.length + PERMANENT_VIDEOS.length;
  var ringRadii = buildRingRadii(TOTAL_PERMANENT);

  // Dibujar los anillos de órbita en la escena
  for (var rj = 0; rj < ringRadii.length; rj++) {
    var rr = ringRadii[rj];
    var rgeo = new THREE.RingGeometry(rr - 0.4, rr + 0.4, 128);
    var rmat = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, transparent: true, opacity: 0.06 });
    var rmesh = new THREE.Mesh(rgeo, rmat);
    rmesh.rotation.x = Math.PI / 2;
    scene.add(rmesh);
  }

  // ── Photo & Video System ─────────────────────
  var photos = [];
  var photoCount = 0;
  var videoElements = [];

  var PALETTES = [
    { bg: '#ff6b9d', accent: '#ff2d78' },
    { bg: '#f97316', accent: '#ea580c' },
    { bg: '#a855f7', accent: '#7c3aed' },
    { bg: '#3b82f6', accent: '#1d4ed8' },
    { bg: '#10b981', accent: '#059669' },
    { bg: '#f59e0b', accent: '#d97706' },
    { bg: '#ec4899', accent: '#db2777' },
    { bg: '#06b6d4', accent: '#0891b2' }
  ];

  var EMOJIS = ['💖','🌟','💕','✨','💝','🌸','💫','🎀','🦋','💞','🌙','🎵','🌺','🍀','⭐'];

  function makePlaceholderTexture(idx) {
    var size = 256;
    var cv = document.createElement('canvas');
    cv.width = cv.height = size;
    var ctx = cv.getContext('2d');
    var p = PALETTES[idx % PALETTES.length];
    ctx.fillStyle = p.bg;
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = p.accent;
    for (var i = 0; i < 6; i++) {
      var x = Math.random() * size, y = Math.random() * size;
      ctx.beginPath();
      ctx.arc(x, y, 20 + Math.random() * 30, 0, Math.PI * 2);
      ctx.globalAlpha = 0.25;
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(0, 0, size, size);
    ctx.font = '80px serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(EMOJIS[idx % EMOJIS.length], size / 2, size / 2 - 10);
    ctx.font = 'bold 18px sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.fillText('Cargando…', size / 2, size / 2 + 55);
    return new THREE.CanvasTexture(cv);
  }

  function makeVideoThumbnailCanvas(videoEl, idx) {
    var size = 256;
    var cv = document.createElement('canvas');
    cv.width = cv.height = size;
    var ctx = cv.getContext('2d');
    try {
      ctx.drawImage(videoEl, 0, 0, size, size);
    } catch(e) {
      var p = PALETTES[idx % PALETTES.length];
      ctx.fillStyle = p.bg;
      ctx.fillRect(0, 0, size, size);
    }
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(0, 0, size, size);
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, 36, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(168,85,247,0.85)';
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(size / 2 - 10, size / 2 - 16);
    ctx.lineTo(size / 2 + 18, size / 2);
    ctx.lineTo(size / 2 - 10, size / 2 + 16);
    ctx.closePath();
    ctx.fillStyle = '#fff';
    ctx.fill();
    return cv;
  }

  function addItem(texture, label, dateStr, isVideo, imageUrl, videoEl) {
    var idx = photoCount++;
    var orbitR = ringRadii[Math.floor(Math.random() * ringRadii.length)];
    var startAngle = Math.random() * Math.PI * 2;
    var tilt = (Math.random() - 0.5) * 0.5;
    var yOffset = (Math.random() - 0.5) * 50;
    var speed = (0.0006 + Math.random() * 0.0008) * (Math.random() < 0.5 ? 1 : -1);
    var photoW = 16, photoH = 12;

    var geo = new THREE.PlaneGeometry(photoW, photoH);
    var frameMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(photoW + 1.5, photoH + 1.5),
      new THREE.MeshBasicMaterial({ color: isVideo ? 0xd8b4fe : 0xffffff, side: THREE.DoubleSide, transparent: true, opacity: 0.9 })
    );
    frameMesh.position.z = -0.05;

    var mat = new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide, transparent: true });
    var mesh = new THREE.Mesh(geo, mat);
    mesh.add(frameMesh);

    var group = new THREE.Group();
    group.add(mesh);
    scene.add(group);

    var data = {
      group: group,
      mesh: mesh,
      orbit: { angle: startAngle, r: orbitR, tilt: tilt, yOffset: yOffset, speed: speed },
      label: label || 'Recuerdo',
      date: dateStr || '',
      texture: texture,
      imageUrl: imageUrl || '',
      isVideo: isVideo || false,
      videoEl: videoEl || null,
      idx: idx
    };

    mesh.userData.photoData = data;
    photos.push(data);
    updateStats();
    return data;
  }

  // ── CARGA DE FOTOS PERMANENTES ────────────────
  var loader = new THREE.TextureLoader();
  loader.crossOrigin = 'anonymous';

  PERMANENT_PHOTOS.forEach(function(item, i) {
    // Placeholder mientras carga
    var placeholder = makePlaceholderTexture(i);
    var data = addItem(placeholder, item.label, item.date, false, item.src, null);

    loader.load(
      item.src,
      function(tex) {
        // Reemplaza textura placeholder con la real
        data.mesh.material.map = tex;
        data.mesh.material.needsUpdate = true;
        data.texture = tex;
        data.imageUrl = item.src;
      },
      undefined,
      function(err) {
        console.warn('No se pudo cargar foto:', item.src, err);
      }
    );
  });

  // ── CARGA DE VIDEOS PERMANENTES ───────────────
  PERMANENT_VIDEOS.forEach(function(item, i) {
    var idx = PERMANENT_PHOTOS.length + i;
    var placeholder = makePlaceholderTexture(idx);
    var data = addItem(placeholder, item.label, item.date, true, item.src, null);

    var videoEl = document.createElement('video');
    videoEl.src = item.src;
    videoEl.muted = true;
    videoEl.loop  = true;
    videoEl.playsInline = true;
    videoEl.crossOrigin = 'anonymous';
    videoElements.push(videoEl);
    data.videoEl = videoEl;

    videoEl.addEventListener('loadeddata', function() {
      videoEl.currentTime = 0.1;
    });

    videoEl.addEventListener('seeked', function onSeeked() {
      videoEl.removeEventListener('seeked', onSeeked);
      var thumbCanvas = makeVideoThumbnailCanvas(videoEl, idx);
      var tex = new THREE.CanvasTexture(thumbCanvas);
      data.mesh.material.map = tex;
      data.mesh.material.needsUpdate = true;
      data.texture = tex;
    });

    setTimeout(function() {
      if (data.texture === placeholder) {
        var thumbCanvas = makeVideoThumbnailCanvas(videoEl, idx);
        var tex = new THREE.CanvasTexture(thumbCanvas);
        data.mesh.material.map = tex;
        data.mesh.material.needsUpdate = true;
        data.texture = tex;
      }
    }, 2500);

    videoEl.load();
  });

  // ── Panel Elements ───────────────────────────
  var raycaster = new THREE.Raycaster();
  var mouse = new THREE.Vector2();
  var tooltip    = document.getElementById('tooltip');
  var panel      = document.getElementById('photo-panel');
  var panelImg   = document.getElementById('panel-img');
  var panelImgWrap   = document.getElementById('panel-img-wrap');
  var panelVideo = document.getElementById('panel-video');
  var panelVideoWrap = document.getElementById('panel-video-wrap');
  var panelLabel = document.getElementById('panel-label');
  var panelDate  = document.getElementById('panel-date');
  var panelClose = document.getElementById('panel-close');
  var panelSave  = document.getElementById('panel-save');

  var hoveredMesh  = null;
  var selectedPhoto = null;

  function getPhotoMeshes() {
    var meshes = [];
    for (var i = 0; i < photos.length; i++) meshes.push(photos[i].mesh);
    return meshes;
  }


  // Auto-resize textarea to show full description
  function autoResizeTextarea(el) {
    el.style.height = 'auto';
    el.style.height = el.scrollHeight + 'px';
  }
  panelDate.addEventListener('input', function() { autoResizeTextarea(this); });

  function showPanel(data) {
    if (!panelVideo.paused) panelVideo.pause();

    if (data.isVideo) {
      panelImgWrap.classList.add('hidden');
      panelVideoWrap.classList.add('visible');
      panelVideo.src = data.imageUrl;
      panelVideo.load();
    } else {
      panelVideoWrap.classList.remove('visible');
      panelImgWrap.classList.remove('hidden');
      if (data.imageUrl) {
        panelImg.src = data.imageUrl;
      } else if (data.texture && data.texture.image instanceof HTMLCanvasElement) {
        panelImg.src = data.texture.image.toDataURL();
      } else if (data.texture && data.texture.image instanceof HTMLImageElement) {
        panelImg.src = data.texture.image.src;
      } else {
        panelImg.src = '';
      }
    }


    // Set blurred background
    var bgBlur = document.getElementById('panel-bg-blur');
    if (bgBlur) {
      if (data.isVideo) {
        bgBlur.style.backgroundImage = '';
      } else if (data.imageUrl) {
        bgBlur.style.backgroundImage = 'url(' + data.imageUrl + ')';
      } else if (data.texture && data.texture.image instanceof HTMLCanvasElement) {
        bgBlur.style.backgroundImage = 'url(' + data.texture.image.toDataURL() + ')';
      } else {
        bgBlur.style.backgroundImage = '';
      }
    }

    panelLabel.value = data.label;
    panelDate.value  = data.date || '';
    setTimeout(function(){ autoResizeTextarea(panelDate); }, 10);
    panel.classList.add('visible');
    document.body.classList.add('panel-open');
  }

  function onMouseMove(e) {
    var rect = canvas.getBoundingClientRect();
    mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(mouse, camera);
    var hits = raycaster.intersectObjects(getPhotoMeshes());
    if (hits.length > 0) {
      var d = hits[0].object.userData.photoData;
      if (d) {
        canvas.style.cursor = 'pointer';
        tooltip.textContent = (d.isVideo ? '▶ ' : '') + d.label;
        tooltip.style.left = (e.clientX + 14) + 'px';
        tooltip.style.top  = (e.clientY - 28) + 'px';
        tooltip.classList.add('show');
        hoveredMesh = hits[0].object;
      }
    } else {
      canvas.style.cursor = isDragging ? 'grabbing' : 'grab';
      tooltip.classList.remove('show');
      hoveredMesh = null;
    }
  }

  function onClick(e) {
    if (dragDelta > 4) return;
    raycaster.setFromCamera(mouse, camera);
    var hits = raycaster.intersectObjects(getPhotoMeshes());
    if (hits.length > 0) {
      var data = hits[0].object.userData.photoData;
      if (!data) return;
      selectedPhoto = data;
      showPanel(data);
      var wp = new THREE.Vector3();
      data.group.getWorldPosition(wp);
      var angle = Math.atan2(wp.x, wp.z);
      cam.tTheta = angle;
      cam.tPhi   = Math.PI / 3;
      cam.tR     = Math.max(70, Math.sqrt(wp.x * wp.x + wp.z * wp.z) + 35);
    }
  }

  var panelDelete = document.getElementById('panel-delete');

  panelDelete.addEventListener('click', function() {
    if (!selectedPhoto) return;
    var data = selectedPhoto;
    if (!confirm('¿Eliminar "' + data.label + '"?')) return;
    scene.remove(data.group);
    var idx = photos.indexOf(data);
    if (idx !== -1) photos.splice(idx, 1);
    if (data.imageUrl && data.imageUrl.indexOf('blob:') === 0) {
      URL.revokeObjectURL(data.imageUrl);
    }
    if (data.videoEl) {
      data.videoEl.pause();
      data.videoEl.src = '';
    }
    photoCount = photos.length;
    updateStats();
    if (!panelVideo.paused) panelVideo.pause();
    panel.classList.remove('visible');
    document.body.classList.remove('panel-open');
    selectedPhoto = null;
  });

  panelSave.addEventListener('click', function() {
    if (!selectedPhoto) return;
    selectedPhoto.label = panelLabel.value.trim() || 'Recuerdo';
    selectedPhoto.date  = panelDate.value.trim();
    panelSave.textContent = '✅ Guardado';
    setTimeout(function() { panelSave.textContent = '💾 Guardar'; }, 1500);
  });

  panelClose.addEventListener('click', function() {
    if (!panelVideo.paused) panelVideo.pause();
    panel.classList.remove('visible');
    document.body.classList.remove('panel-open');
    selectedPhoto = null;
  });

  // ── Drag / Orbit Controls ────────────────────
  var isDragging = false;
  var prevMouse  = { x: 0, y: 0 };
  var dragDelta  = 0;

  function startDrag(x, y) { isDragging = true; prevMouse = { x: x, y: y }; dragDelta = 0; canvas.style.cursor = 'grabbing'; }
  function endDrag() { isDragging = false; canvas.style.cursor = 'grab'; }
  function moveDrag(x, y) {
    if (!isDragging) return;
    var dx = x - prevMouse.x, dy = y - prevMouse.y;
    dragDelta += Math.abs(dx) + Math.abs(dy);
    cam.tTheta -= dx * 0.005;
    cam.tPhi    = Math.max(0.25, Math.min(Math.PI - 0.25, cam.tPhi + dy * 0.005));
    prevMouse  = { x: x, y: y };
  }

  canvas.addEventListener('mousedown', function(e) { startDrag(e.clientX, e.clientY); });
  window.addEventListener('mouseup', endDrag);
  window.addEventListener('mousemove', function(e) { moveDrag(e.clientX, e.clientY); onMouseMove(e); });
  canvas.addEventListener('click', onClick);

  canvas.addEventListener('wheel', function(e) {
    e.preventDefault();
    cam.tR = Math.max(50, Math.min(500, cam.tR + e.deltaY * 0.25));
  }, { passive: false });


  // Prevenir zoom por pellizco en iOS Safari
  canvas.addEventListener('gesturestart',  function(e){ e.preventDefault(); }, { passive: false });
  canvas.addEventListener('gesturechange', function(e){ e.preventDefault(); }, { passive: false });
  canvas.addEventListener('gestureend',    function(e){ e.preventDefault(); }, { passive: false });

  canvas.addEventListener('touchstart', function(e) {
    if (e.touches.length === 1) startDrag(e.touches[0].clientX, e.touches[0].clientY);
  }, { passive: true });
  canvas.addEventListener('touchend', endDrag);
  canvas.addEventListener('touchmove', function(e) {
    if (e.touches.length === 1) moveDrag(e.touches[0].clientX, e.touches[0].clientY);
  }, { passive: true });

  // ── File Upload: Fotos adicionales ───────────
  document.getElementById('file-input-photo').addEventListener('change', function() {
    var files = Array.from(this.files);
    var loader2 = new THREE.TextureLoader();
    files.forEach(function(file) {
      var url = URL.createObjectURL(file);
      loader2.load(url, function(tex) {
        var now = new Date();
        var dateStr = now.toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' });
        var name = file.name.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' ');
        addItem(tex, name || 'Mi foto', dateStr, false, url, null);
        // Expandir órbitas si se superó la capacidad
        ringRadii = buildRingRadii(photos.length);
      });
    });
    this.value = '';
  });

  // ── File Upload: Videos adicionales ──────────
  document.getElementById('file-input-video').addEventListener('change', function() {
    var files = Array.from(this.files);
    files.forEach(function(file) {
      var url = URL.createObjectURL(file);
      var videoEl = document.createElement('video');
      videoEl.src = url;
      videoEl.muted = true;
      videoEl.loop  = true;
      videoEl.playsInline = true;
      videoEl.crossOrigin = 'anonymous';
      videoElements.push(videoEl);

      videoEl.addEventListener('loadeddata', function() {
        videoEl.currentTime = 0.1;
      });

      videoEl.addEventListener('seeked', function onSeeked() {
        videoEl.removeEventListener('seeked', onSeeked);
        var thumbCanvas = makeVideoThumbnailCanvas(videoEl, photoCount);
        var tex = new THREE.CanvasTexture(thumbCanvas);
        var now = new Date();
        var dateStr = now.toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' });
        var name = file.name.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' ');
        addItem(tex, name || 'Mi video', dateStr, true, url, videoEl);
        ringRadii = buildRingRadii(photos.length);
      });

      setTimeout(function() {
        if (!photos.some(function(p){ return p.videoEl === videoEl; })) {
          var thumbCanvas = makeVideoThumbnailCanvas(videoEl, photoCount);
          var tex = new THREE.CanvasTexture(thumbCanvas);
          var now = new Date();
          var dateStr = now.toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' });
          var name = file.name.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' ');
          addItem(tex, name || 'Mi video', dateStr, true, url, videoEl);
          ringRadii = buildRingRadii(photos.length);
        }
      }, 2000);

      videoEl.load();
    });
    this.value = '';
  });

  // ── Pause / Play ─────────────────────────────
  var paused = false;
  document.getElementById('btn-toggle-orbit').addEventListener('click', function() {
    paused = !paused;
    this.textContent = paused ? '▶ Reanudar' : '⏸ Pausar';
  });

  // ── Reset ─────────────────────────────────────
  document.getElementById('btn-reset').addEventListener('click', function() {
    cam.tTheta = 0; cam.tPhi = Math.PI / 3; cam.tR = 200;
    if (!panelVideo.paused) panelVideo.pause();
    panel.classList.remove('visible');
    document.body.classList.remove('panel-open');
    selectedPhoto = null;
  });

  // ── Stats ─────────────────────────────────────
  function updateStats() {
    var el = document.getElementById('stat-count');
    if(el) el.textContent = photoCount + (photoCount === 1 ? ' recuerdo' : ' recuerdos');
  }
  updateStats();

  var frames = 0, lastFpsTime = performance.now();
  function updateFPS() {
    frames++;
    var now = performance.now();
    if (now - lastFpsTime >= 1000) {
      var el = document.getElementById('stat-fps');
      if(el) el.textContent = frames + ' fps';
      frames = 0; lastFpsTime = now;
    }
  }

  // ── Resize ────────────────────────────────────
  window.addEventListener('resize', function() {
    renderer.setSize(W(), H());
    camera.aspect = W() / H();
    camera.updateProjectionMatrix();
  });

  // ── Animation Loop ────────────────────────────
  var t = 0;
  var lookTarget = new THREE.Vector3();

  setTimeout(function() {
    loadingEl.classList.add('fade');
    setTimeout(function() { loadingEl.remove(); }, 700);
  }, 600);

  function animate() {
    requestAnimationFrame(animate);
    updateFPS();
    if (!paused) t += 0.016;

    // Camera smooth
    cam.theta += (cam.tTheta - cam.theta) * cam.lerp;
    cam.phi   += (cam.tPhi   - cam.phi)   * cam.lerp;
    cam.r     += (cam.tR     - cam.r)     * cam.lerp;
    camera.position.copy(camPos());
    camera.lookAt(lookTarget);

    if (!paused) {
      for (var i = 0; i < photos.length; i++) {
        var p = photos[i];
        var o = p.orbit;
        o.angle += o.speed;
        p.group.position.x = Math.cos(o.angle) * o.r;
        p.group.position.z = Math.sin(o.angle) * o.r;
        p.group.position.y = o.yOffset + Math.sin(o.angle * 2 + o.tilt) * 10;
        p.group.lookAt(camera.position);

        var isHov = (hoveredMesh === p.mesh);
        var ts = isHov ? 1.18 : 1.0;
        p.group.scale.lerp(new THREE.Vector3(ts, ts, ts), 0.1);

        // Glow hover effect
        if (isHov) {
          glowSprite.visible = true;
          glowSprite.position.copy(p.group.position);
          glowSprite.material.opacity = Math.min(glowSprite.material.opacity + 0.08, 0.85);
        }


        if (p.isVideo && p.videoEl && p.videoEl.readyState >= 2) {
          if (!selectedPhoto || selectedPhoto !== p || panelVideo.paused) {
            p.texture.needsUpdate = true;
          }
        }
      }
    }

    // Core pulse
    if (!paused) {
      var pulse = 1 + 0.1 * Math.sin(t * 2.5);
      coreMesh.scale.setScalar(pulse);
      for (var ci = 0; ci < coreGroup.children.length; ci++) {
        var c = coreGroup.children[ci];
        if (c.userData.ringIdx !== undefined) {
          var s = 1 + 0.4 * ((Math.sin(t * 2 + c.userData.ringIdx * 1.2) + 1) / 2);
          c.scale.setScalar(s);
          c.material.opacity = 0.15 * (1 - (Math.sin(t * 2 + c.userData.ringIdx) + 1) / 2 * 0.6);
          c.lookAt(camera.position);
        }
      }
    }


    // Fade glow when not hovering
    if (!hoveredMesh) {
      glowSprite.material.opacity = Math.max(glowSprite.material.opacity - 0.06, 0);
      if (glowSprite.material.opacity === 0) glowSprite.visible = false;
    }

    stars1.rotation.y += 0.00008;
    stars2.rotation.y -= 0.00005;

    renderer.render(scene, camera);
  }

  animate();

}());