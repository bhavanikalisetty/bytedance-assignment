// This interactive material study stays in the UI. It is never a provider input.
import * as T from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
class CoreView extends HTMLElement {
  connectedCallback() {
    if (this.disposeView) return;
    let renderer;
    try {
      renderer = new T.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: "low-power",
      });
    } catch {
      this.innerHTML =
        '<div class="core-fallback" aria-label="Ivory quest drum with a cobalt band and two handles"></div>';
      return;
    }
    const canvas = renderer.domElement;
    canvas.setAttribute(
      "aria-label",
      "Rotate the ivory quest drum with drag or the left and right arrow keys",
    );
    canvas.setAttribute("role", "img");
    canvas.tabIndex = 0;
    this.append(canvas);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.65));
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.25;
    const scene = new T.Scene(),
      camera = new T.PerspectiveCamera(31, 1, 0.1, 80);
    const pm = new T.PMREMGenerator(renderer),
      room = new RoomEnvironment(),
      env = pm.fromScene(room, 0.04);
    scene.environment = env.texture;
    const rig = new T.Group(),
      drum = new T.Group();
    scene.add(rig);
    rig.add(drum);
    const mat = (c, metalness, roughness) =>
      new T.MeshStandardMaterial({ color: c, metalness, roughness });
    const ivory = mat(0xe6dfc7, 0.42, 0.34),
      blue = mat(0x173b99, 0.55, 0.29),
      black = mat(0x151a22, 0.72, 0.27),
      steel = mat(0x877e6c, 0.76, 0.32);
    function piece(g, m, parent = drum) {
      const mesh = new T.Mesh(g, m);
      parent.add(mesh);
      return mesh;
    }
    const path = [
      [-0.92, 0.0001],
      [-0.92, 0.56],
      [-0.89, 0.65],
      [-0.81, 0.74],
      [-0.7, 0.79],
      [0.7, 0.79],
      [0.81, 0.74],
      [0.89, 0.65],
      [0.92, 0.56],
      [0.92, 0.0001],
    ];
    piece(
      new T.LatheGeometry(
        path.map(([y, x]) => new T.Vector2(x, y)),
        96,
      ),
      ivory,
    );
    // A single slanted stripe conforms to the cylindrical wall.
    const pos = [],
      ix = [];
    for (let i = 0; i <= 128; i++) {
      const a = (i / 128) * Math.PI * 2;
      for (const edge of [-0.155, 0.155])
        pos.push(
          0.795 * Math.sin(a),
          edge + 0.22 * Math.cos(a),
          0.795 * Math.cos(a),
        );
      if (i) {
        const n = 2 * i;
        ix.push(n - 2, n, n - 1, n - 1, n, n + 1);
      }
    }
    const stripe = new T.BufferGeometry();
    stripe.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    stripe.setIndex(ix);
    stripe.computeVertexNormals();
    blue.side = T.DoubleSide;
    piece(stripe, blue);
    for (const end of [-1, 1]) {
      for (const [rad, h] of [
        [0.752, 0.803],
        [0.664, 0.87],
      ]) {
        const rim = piece(new T.TorusGeometry(rad, 0.022, 10, 88), steel);
        rim.rotation.x = Math.PI / 2;
        rim.position.y = end * h;
      }
      const ring = new T.CurvePath();
      const pts = [
        [-0.39, 0.9],
        [-0.39, 1.15],
        [-0.31, 1.25],
        [0.3, 1.25],
        [0.39, 1.15],
        [0.39, 0.9],
      ];
      const v = pts.map(([x, y]) => new T.Vector3(x, end * y, 0));
      for (let i = 1; i < v.length; i++)
        ring.add(new T.LineCurve3(v[i - 1], v[i]));
      piece(new T.TubeGeometry(ring, 50, 0.079, 12, false), black);
      for (const x of [-0.39, 0.39]) {
        const foot = piece(
          new T.CylinderGeometry(0.137, 0.152, 0.06, 24),
          black,
        );
        foot.position.set(x, 0.928 * end, 0);
      }
      for (let k = 0; k < 12; k++) {
        const a = (k * Math.PI) / 6;
        const dot = piece(new T.CylinderGeometry(0.035, 0.035, 0.02, 6), steel);
        dot.position.set(0.47 * Math.sin(a), end * 0.926, 0.47 * Math.cos(a));
      }
    }
    const light = new T.DirectionalLight(0xffbc73, 4);
    light.position.set(-4, 5, 5);
    scene.add(light);
    const fill = new T.DirectionalLight(0x8cddeb, 2);
    fill.position.set(4, 2, -2);
    scene.add(fill);
    drum.rotation.z = -1.06;
    drum.rotation.x = 0.37;
    rig.rotation.y = -0.4;
    camera.position.set(0.15, 0.85, 5.4);
    camera.lookAt(0, 0, 0);
    const draw = () => {
      renderer.render(scene, camera);
    };
    const resize = new ResizeObserver(() => {
      const { width, height } = this.getBoundingClientRect();
      if (!width || !height) return;
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      draw();
    });
    resize.observe(this);
    let last;
    canvas.onpointerdown = (e) => {
      last = e.clientX;
      canvas.setPointerCapture(e.pointerId);
    };
    canvas.onpointermove = (e) => {
      if (last === undefined) return;
      rig.rotation.y += (e.clientX - last) * 0.014;
      last = e.clientX;
      draw();
    };
    canvas.onpointerup = canvas.onpointercancel = () => {
      last = undefined;
    };
    canvas.onkeydown = (e) => {
      if (["ArrowLeft", "ArrowRight"].includes(e.key)) {
        e.preventDefault();
        rig.rotation.y += e.key === "ArrowLeft" ? -0.2 : 0.2;
        draw();
      }
    };
    this.disposeView = () => {
      resize.disconnect();
      scene.traverse((o) => o.geometry?.dispose());
      [ivory, blue, black, steel].forEach((m) => m.dispose());
      room.dispose();
      env.dispose();
      pm.dispose();
      renderer.dispose();
      canvas.remove();
    };
  }
  disconnectedCallback() {
    this.disposeView?.();
    this.disposeView = null;
  }
}
customElements.define("core-view", CoreView);
