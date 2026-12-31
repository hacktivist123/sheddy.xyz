import * as T from "three";

// Capture the underside of the actual equipment once. Two radii give a tight
// contact shadow and softer falloff around objects raised off the surface.
export function contact(
  renderer: T.WebGLRenderer,
  scene: T.Scene,
  model: T.Object3D,
  surface: T.Box3,
  mat: T.Box3
) {
  const span = surface.getSize(new T.Vector3()),
    mid = surface.getCenter(new T.Vector3());
  const w = span.x,
    d = span.z,
    y = surface.max.y;
  if (!(w > 0 && d > 0 && Number.isFinite(y))) return;
  const fromBelow = new T.OrthographicCamera(
    -w / 2,
    w / 2,
    d / 2,
    -d / 2,
    0.0001,
    0.28
  );
  fromBelow.position.set(mid.x, y + 0.0003, mid.z);
  fromBelow.rotation.x = Math.PI / 2;
  const height = new T.ShaderMaterial({
    side: T.DoubleSide,
    vertexShader: `varying float z;
  void main(){vec4 v=modelViewMatrix*vec4(position,1.);z=-v.z;gl_Position=projectionMatrix*v;}`,
    fragmentShader: `varying float z;
  void main(){gl_FragColor=vec4(exp(-z*58.),exp(-z*12.),0.,1.);}`,
  });
  const buffer = (depthBuffer = false) =>
    new T.WebGLRenderTarget(1536, Math.round((1536 * d) / w), {
      depthBuffer,
    });
  const raw = buffer(true),
    a = buffer(),
    b = buffer();
  const blur = new T.ShaderMaterial({
    uniforms: {
      tex: { value: raw.texture },
      stepUV: { value: new T.Vector2() },
    },
    vertexShader: `varying vec2 p;void main(){p=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader: `varying vec2 p;uniform sampler2D tex;uniform vec2 stepUV;
 void main(){vec2 c=vec2(0.);float total=0.;
 for(int j=-24;j<=24;j++){float t=float(j)/3.;float f=exp(-t*t/26.);
 c.r+=texture2D(tex,p+t*stepUV*1.4).r*f;
 c.g+=texture2D(tex,p+t*stepUV*6.).g*f;total+=f;}
 gl_FragColor=vec4(c/total,0.,1.);}`,
  });
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), blur);
  quad.frustumCulled = false;
  const overlays: T.Mesh[] = [];
  function plane(bounds: T.Box3) {
    const s = bounds.getSize(new T.Vector3()),
      m = bounds.getCenter(new T.Vector3());
    const material = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        shadow: { value: b.texture },
        origin: { value: new T.Vector2(surface.min.x, surface.min.z) },
        size: { value: new T.Vector2(w, d) },
      },
      vertexShader: `varying vec2 coord;void main(){vec4 v=modelMatrix*vec4(position,1.);coord=v.xz;gl_Position=projectionMatrix*viewMatrix*v;}`,
      fragmentShader: `varying vec2 coord;uniform sampler2D shadow;uniform vec2 origin,size;
    void main(){vec2 p=(coord-origin)/size;
    vec2 oc=texture2D(shadow,p).rg;gl_FragColor=vec4(.025,.015,.035,min(.72,.39*oc.r+.31*oc.g));}`,
    });
    const overlay = new T.Mesh(
      new T.PlaneGeometry(s.x - 0.01, s.z - 0.01),
      material
    );
    overlay.rotation.x = -Math.PI / 2;
    overlay.position.set(m.x, bounds.max.y + 0.00015, m.z);
    scene.add(overlay);
    overlays.push(overlay);
  }
  plane(surface);
  if (!mat.isEmpty()) plane(mat);
  function bake() {
    const hidden: T.Mesh[] = [];
    model.traverse((o) => {
      if (
        o instanceof T.Mesh &&
        o.visible &&
        o.userData.item === 0 &&
        /^(Woven charcoal|Porcelain|Powder coat)/.test(o.material.name)
      ) {
        o.visible = false;
        hidden.push(o);
      }
    });
    overlays.forEach((o) => (o.visible = false));
    const old = renderer.getRenderTarget();
    scene.overrideMaterial = height;
    renderer.setRenderTarget(raw);
    renderer.render(scene, fromBelow);
    scene.overrideMaterial = null;
    hidden.forEach((o) => (o.visible = true));
    overlays.forEach((o) => (o.visible = true));
    for (const [source, dest, x, z] of [
      [raw, a, 1 / raw.width, 0],
      [a, b, 0, 1 / raw.height],
    ] as const) {
      blur.uniforms.tex.value = source.texture;
      blur.uniforms.stepUV.value.set(x, z);
      renderer.setRenderTarget(dest);
      renderer.render(quad, fromBelow);
    }
    renderer.setRenderTarget(old);
    // Only the final shadow is sampled while the camera moves.
    raw.dispose();
    a.dispose();
  }
  bake();
  return bake;
}
