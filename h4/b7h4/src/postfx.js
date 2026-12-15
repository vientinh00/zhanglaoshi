import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";

// Multi-Stage Cinema Grade + Pitch-Black Night Darkness + REAL FLIR Thermal Infrared Scope Shader!
const SpyScopeShader = {
  uniforms: {
    tDiffuse: { value: null },
    uResolution: { value: new THREE.Vector2(1280, 720) },
    uTime: { value: 0 },
    uScopeAmount: { value: 0 },
    uScopeCenter: { value: new THREE.Vector2(0.5, 0.5) },
    uScopeRadius: { value: 0.44 },
    uInfrared: { value: 0 },     // 0 = Optical Glass, 1 = FLIR Thermal Infrared Night Vision!
    uNightDark: { value: 0 },    // 1 on night missions -> crushes non-IR shadows to pitch black, only faint fire glimmers!
    uGradeTint: { value: new THREE.Vector3(1.03, 1.01, 0.96) },
    uFlash: { value: 0 },
    uAlarmPulse: { value: 0 }
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform vec2 uResolution;
    uniform float uTime;
    uniform float uScopeAmount;
    uniform vec2 uScopeCenter;
    uniform float uScopeRadius;
    uniform float uInfrared;
    uniform float uNightDark;
    uniform vec3 uGradeTint;
    uniform float uFlash;
    uniform float uAlarmPulse;
    varying vec2 vUv;

    float rand(vec2 co) {
      return fract(sin(dot(co, vec2(12.9898, 78.233))) * 43758.5453);
    }

    vec3 sampleCA(vec2 uv, vec2 dir, float amt) {
      float r = texture2D(tDiffuse, uv + dir * amt).r;
      float g = texture2D(tDiffuse, uv).g;
      float b = texture2D(tDiffuse, uv - dir * amt).b;
      return vec3(r, g, b);
    }

    // Authentic Military FLIR Ironbow Thermal Palette
    vec3 thermalRamp(float h) {
      vec3 c0 = vec3(0.01, 0.03, 0.11); // Freezing dark night backdrop
      vec3 c1 = vec3(0.08, 0.12, 0.40); // Cool stone / ground / trees
      vec3 c2 = vec3(0.58, 0.10, 0.48); // Mid warmth
      vec3 c3 = vec3(0.96, 0.34, 0.08); // Living human torso / warm clothes
      vec3 c4 = vec3(1.00, 0.88, 0.22); // Hot human head / hands / flame
      vec3 c5 = vec3(1.00, 0.99, 0.94); // Blazing white-hot signature
      if (h < 0.20) return mix(c0, c1, h / 0.20);
      if (h < 0.42) return mix(c1, c2, (h - 0.20) / 0.22);
      if (h < 0.66) return mix(c2, c3, (h - 0.42) / 0.24);
      if (h < 0.86) return mix(c3, c4, (h - 0.66) / 0.20);
      return mix(c4, c5, clamp((h - 0.86) / 0.14, 0.0, 1.0));
    }

    void main() {
      float aspect = uResolution.x / max(1.0, uResolution.y);
      vec2 delta = vUv - uScopeCenter;
      vec2 aDelta = vec2(delta.x * (aspect > 1.0 ? aspect : 1.0), delta.y * (aspect < 1.0 ? 1.0 / aspect : 1.0));
      float dist = length(aDelta);
      float normR = dist / max(0.001, uScopeRadius);

      vec3 col;
      if (uScopeAmount > 0.995 && normR > 1.012) {
        // PERF: fully scoped & outside the lens tube -> pure black, skip all texture taps
        col = vec3(0.0);
      } else if (uScopeAmount > 0.01) {
        float edgeCurve = smoothstep(0.42, 1.04, normR);
        vec2 sampleUv = uScopeCenter + delta * (1.0 - edgeCurve * 0.068 * uScopeAmount);
        vec2 radialDir = dist > 0.0001 ? normalize(delta) : vec2(0.0);

        float ca = (0.0005 + edgeCurve * 0.0040) * uScopeAmount * (1.0 - uInfrared * 0.65);
        col = sampleCA(sampleUv, radialDir, ca);

        float blur = smoothstep(0.70, 1.02, normR) * 0.0020 * uScopeAmount;
        if (blur > 0.0002) {
          vec3 s = col * 0.4;
          s += texture2D(tDiffuse, sampleUv + vec2( blur,  blur)).rgb * 0.15;
          s += texture2D(tDiffuse, sampleUv + vec2(-blur,  blur)).rgb * 0.15;
          s += texture2D(tDiffuse, sampleUv + vec2( blur, -blur)).rgb * 0.15;
          s += texture2D(tDiffuse, sampleUv + vec2(-blur, -blur)).rgb * 0.15;
          col = s;
        }

        if (uInfrared > 0.01) {
          // Real FLIR Thermal Amplification: cold dark night becomes deep navy-blue, while living bodies & flames blaze white-gold!
          float warmSig = max(0.0, col.r * 1.45 - col.b * 0.35);
          float lum = dot(col, vec3(0.45, 0.38, 0.17));
          float gain = mix(1.55, 2.95, uNightDark);
          float heat = clamp(pow(lum * gain + warmSig * 1.25, 0.78), 0.0, 1.0);
          vec3 irCol = thermalRamp(heat);
          float scan = 0.93 + 0.07 * sin(vUv.y * uResolution.y * 0.95 + uTime * 9.0);
          float irNoise = (rand(vUv * uResolution * 0.45 + fract(uTime * 19.0)) - 0.5) * 0.048;
          irCol = irCol * scan + irNoise;
          col = mix(col, irCol, uInfrared * uScopeAmount);
        }

        // Rim glare (gold optical vs neon-cyan IR)
        float rimGlow = smoothstep(0.89, 0.99, normR) * (1.0 - smoothstep(0.99, 1.02, normR));
        vec3 rimColor = mix(vec3(0.32, 0.24, 0.13), vec3(0.18, 0.75, 0.65), uInfrared);
        col += rimColor * rimGlow * 0.5 * uScopeAmount;

        // 100% pitch black exterior outside circular lens
        float tubeMask = 1.0 - smoothstep(0.975, 1.005, normR);
        col *= mix(1.0, tubeMask, uScopeAmount);
      } else {
        vec2 cDelta = vUv - 0.5;
        float cDist = length(cDelta);
        col = sampleCA(vUv, cDelta, 0.0005 * cDist);
        float vig = smoothstep(1.18, 0.46, cDist);
        col *= mix(0.86, 1.0, vig);
      }

      // On night missions when IR is OFF -> crush ambient scene to pitch darkness so ONLY faint fire glow & silhouettes show!
      float darkCrush = uNightDark * (1.0 - uInfrared * uScopeAmount);
      if (darkCrush > 0.01) {
        // Preserve bright fire embers slightly while crushing everything else into deep dark night!
        float fireKeep = smoothstep(0.22, 0.85, max(col.r, max(col.g, col.b)));
        vec3 dimNight = pow(max(col, 0.0), vec3(1.55)) * mix(0.24, 0.85, fireKeep);
        col = mix(col, dimNight, darkCrush);
      }

      col *= mix(uGradeTint, vec3(1.0), uInfrared * uScopeAmount);
      float grain = (rand(vUv * uResolution * 0.35 + fract(uTime * 14.0)) - 0.5) * 0.011;
      col += grain;
      col += vec3(1.0, 0.92, 0.72) * uFlash;

      if (uAlarmPulse > 0.01) {
        float edge = smoothstep(0.30, 0.72, length(vUv - 0.5));
        col += vec3(0.92, 0.12, 0.18) * edge * uAlarmPulse * 0.58;
      }

      gl_FragColor = vec4(max(col, 0.0), 1.0);
    }
  `
};

// PERF: RenderPass that can be clipped (scissored) to the circular scope lens.
// While fully scoped, everything outside the lens is painted pitch black by SpyScopeShader,
// so rendering the 3D scene there is wasted GPU work (≈ 55% of a 16:9 screen).
class ScopeClipRenderPass extends RenderPass {
  constructor(scene, camera) {
    super(scene, camera);
    this.clipRect = null;      // { x, y, w, h } in CSS pixels (bottom-left origin), or null
    this._clipWasOn = false;
  }
  render(renderer, writeBuffer, readBuffer, deltaTime, maskActive) {
    const rect = this.clipRect;
    if (!rect || this.renderToScreen) {
      if (this._clipWasOn) { readBuffer.scissorTest = false; this._clipWasOn = false; }
      super.render(renderer, writeBuffer, readBuffer, deltaTime, maskActive);
      return;
    }
    const sx = readBuffer.width / Math.max(1, window.innerWidth);
    const sy = readBuffer.height / Math.max(1, window.innerHeight);
    if (!this._clipWasOn) {
      // First clipped frame: wipe stale full-screen pixels so bloom never bleeds old imagery into the lens rim.
      readBuffer.scissorTest = false;
      renderer.setRenderTarget(readBuffer);
      renderer.clear();
      this._clipWasOn = true;
    }
    readBuffer.scissor.set(
      Math.floor(rect.x * sx), Math.floor(rect.y * sy),
      Math.ceil(rect.w * sx), Math.ceil(rect.h * sy)
    );
    readBuffer.scissorTest = true;
    super.render(renderer, writeBuffer, readBuffer, deltaTime, maskActive);
    readBuffer.scissorTest = false;
  }
}

export function createPostFX(renderer, scene, camera, msaaSamples = 2) {
  const w = window.innerWidth;
  const h = window.innerHeight;
  // Lightweight 2x MSAA HalfFloat render target + Half-Res UnrealBloom for silky 60 FPS!
  const rt = new THREE.WebGLRenderTarget(w, h, {
    type: THREE.HalfFloatType,
    samples: renderer.capabilities.isWebGL2 ? msaaSamples : 0
  });

  const composer = new EffectComposer(renderer, rt);
  const renderPass = new ScopeClipRenderPass(scene, camera);
  composer.addPass(renderPass);

  const bloomPass = new UnrealBloomPass(
    new THREE.Vector2(Math.max(1, Math.floor(w * 0.5)), Math.max(1, Math.floor(h * 0.5))),
    0.30, 0.50, 1.12
  );
  composer.addPass(bloomPass);

  const scopePass = new ShaderPass(SpyScopeShader);
  scopePass.uniforms.uResolution.value.set(w, h);
  composer.addPass(scopePass);

  composer.addPass(new OutputPass());

  return {
    composer,
    bloomPass,
    scopePass,
    renderPass,
    // rect in CSS pixels (bottom-left origin) or null to render the full frame
    setClipRect(rect) { renderPass.clipRect = rect; },
    setSamples(n) {
      if (!renderer.capabilities.isWebGL2) return;
      [composer.renderTarget1, composer.renderTarget2].forEach((t) => {
        if (t.samples !== n) { t.samples = n; t.dispose(); }
      });
    },
    resize(width, height) {
      // FIX: keep composer buffers in step with the renderer's (tier / adaptive) pixel ratio.
      // Before, the composer kept the boot-time ratio forever, so HIGH/MOBILE never lowered the render size.
      composer.setPixelRatio(renderer.getPixelRatio());
      composer.setSize(width, height);
      bloomPass.setSize(Math.max(1, Math.floor(width * 0.5)), Math.max(1, Math.floor(height * 0.5)));
      scopePass.uniforms.uResolution.value.set(width, height);
    }
  };
}
