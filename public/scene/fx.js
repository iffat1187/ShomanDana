// Soft shadows, ambient occlusion and fog that light shines through.
import * as THREE from '/scene/vendor/three.module.min.js';
import { EffectComposer } from './vendor/postprocessing/EffectComposer.js';
import { RenderPass } from './vendor/postprocessing/RenderPass.js';
import { GTAOPass } from './vendor/postprocessing/GTAOPass.js';
import { Pass, FullScreenQuad } from './vendor/postprocessing/Pass.js';

// Soft shadows: sharp where things touch, wider as the shadow falls further away. `radius` says how wide per metre.
const chunk = THREE.ShaderChunk.shadowmap_pars_fragment, from = chunk.indexOf('#if defined( SHADOWMAP_TYPE_PCF )'), to = chunk.indexOf('#elif defined( SHADOWMAP_TYPE_PCF_SOFT )');
THREE.ShaderChunk.shadowmap_pars_fragment = `${chunk.slice(0, from)}#if defined( SHADOWMAP_TYPE_PCF )
      float turn = 6.2832 * fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) ), blockers = 0.0, found = 0.0;
      for ( int i = 0; i < 10; i ++ ) {
        float r = sqrt( ( float( i ) + 0.5 ) / 10.0 ), a = float( i ) * 2.39996 + turn;
        float d = unpackRGBAToDepth( texture2D( shadowMap, shadowCoord.xy + vec2( cos( a ), sin( a ) ) * r * 0.014 ) );
        if ( d < shadowCoord.z ) { blockers += d; found += 1.0; }
      }
      if ( found > 0.5 ) {
        float wide = clamp( ( shadowCoord.z - blockers / found ) * shadowRadius, 0.0007, 0.02 ); shadow = 0.0;
        for ( int i = 0; i < 18; i ++ ) {
          float r = sqrt( ( float( i ) + 0.5 ) / 18.0 ), a = float( i ) * 2.39996 + turn;
          shadow += texture2DCompare( shadowMap, shadowCoord.xy + vec2( cos( a ), sin( a ) ) * r * wide, shadowCoord.z );
        }
        shadow /= 18.0;
      }
    ${chunk.slice(to)}`;

const STEPS = 18;
/** Walks along every line of sight, collecting mist where the sun or a lamp reaches it. Also does the final colour step. */
class FogPass extends Pass {
  constructor() {
    super(); this.needsSwap = false;
    this.material = new THREE.ShaderMaterial({
      depthTest: false, depthWrite: false, blending: THREE.NoBlending,
      uniforms: { tDiffuse: { value: null }, tDepth: { value: null }, tShadow: { value: null }, inv: { value: new THREE.Matrix4() }, eye: { value: new THREE.Vector3() }, sun: { value: new THREE.Matrix4() }, sunColor: { value: new THREE.Color() }, air: { value: new THREE.Color() }, density: { value: 0 }, time: { value: 0 }, lamps: { value: Array.from({ length: 4 }, () => new THREE.Vector4()) }, lampColor: { value: new THREE.Color('#ffbe73') } },
      vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4( position.xy, 0.0, 1.0 ); }',
      fragmentShader: `#include <packing>
        varying vec2 vUv; uniform sampler2D tDiffuse, tDepth, tShadow; uniform mat4 inv, sun; uniform vec3 eye, sunColor, air, lampColor; uniform float density, time; uniform vec4 lamps[ 4 ];
        float hash( vec3 p ) { p = fract( p * 0.3183099 + 0.1 ); p *= 17.0; return fract( p.x * p.y * p.z * ( p.x + p.y + p.z ) ); }
        float noise( vec3 x ) { vec3 i = floor( x ), f = fract( x ); f = f * f * ( 3.0 - 2.0 * f );
          return mix( mix( mix( hash( i ), hash( i + vec3( 1, 0, 0 ) ), f.x ), mix( hash( i + vec3( 0, 1, 0 ) ), hash( i + vec3( 1, 1, 0 ) ), f.x ), f.y ), mix( mix( hash( i + vec3( 0, 0, 1 ) ), hash( i + vec3( 1, 0, 1 ) ), f.x ), mix( hash( i + vec3( 0, 1, 1 ) ), hash( i + vec3( 1, 1, 1 ) ), f.x ), f.y ), f.z ); }
        void main() {
          vec4 scene = texture2D( tDiffuse, vUv ); float through = 1.0; vec3 mist = vec3( 0.0 );
          if ( density > 0.0 ) {
            float depth = texture2D( tDepth, vUv ).x; vec4 p = inv * vec4( vec3( vUv, depth ) * 2.0 - 1.0, 1.0 ); vec3 ray = p.xyz / p.w - eye; float far = length( ray ); ray /= far;
            far = min( far, 24.0 ); float near = min( 4.0, far ), size = ( far - near ) / ${STEPS}.0, t = near + size * fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) );
            for ( int i = 0; i < ${STEPS}; i ++, t += size ) {
              vec3 at = eye + ray * t; float d = density * exp( -max( at.y, 0.0 ) * 0.75 ) * ( 0.45 + 1.1 * noise( at * vec3( 0.7, 1.3, 0.7 ) + vec3( time * 0.12, time * 0.03, time * 0.05 ) ) );
              vec3 s = ( sun * vec4( at, 1.0 ) ).xyz; float lit = 1.0;
              if ( s.x > 0.0 && s.x < 1.0 && s.y > 0.0 && s.y < 1.0 && s.z < 1.0 ) lit = step( s.z - 0.002, unpackRGBAToDepth( texture2D( tShadow, s.xy ) ) );
              vec3 light = air + sunColor * lit;
              for ( int j = 0; j < 4; j ++ ) { vec3 v = lamps[ j ].xyz - at; light += lampColor * lamps[ j ].w / ( 0.12 + dot( v, v ) ); }
              float keep = exp( -d * size ); mist += through * ( 1.0 - keep ) * light; through *= keep;
            }
          }
          float alpha = 1.0 - ( 1.0 - scene.a ) * through; vec3 colour = scene.rgb * through + mist;
          gl_FragColor = vec4( colour / max( alpha, 0.0001 ), 1.0 );
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
          gl_FragColor = vec4( gl_FragColor.rgb * alpha, alpha );
        }`,
    });
    this.quad = new FullScreenQuad(this.material);
  }
  render(renderer, write, read) { this.material.uniforms.tDiffuse.value = read.texture; renderer.setRenderTarget(null); this.quad.render(renderer); }
}

export class Effects {
  constructor(renderer) {
    this.renderer = renderer; this.on = true;
    this.composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }));
    this.base = new RenderPass(null, null); this.fog = new FogPass();
    this.ao = new GTAOPass(new THREE.Scene(), new THREE.PerspectiveCamera(), 4, 4, undefined, { radius: 0.32, distanceExponent: 1.4, thickness: 1, scale: 1, samples: 14, screenSpaceRadius: false }, { lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 5, rings: 2, samples: 12 });
    this.ao.blendIntensity = 0.72;
    const size = this.ao.setSize.bind(this.ao); this.ao.setSize = (w, h) => size(Math.ceil(w * 0.6), Math.ceil(h * 0.6)); // occlusion is soft, so fewer pixels are enough
    [this.base, this.ao, this.fog].forEach((p) => this.composer.addPass(p));
  }
  setSize(w, h, ratio) { this.renderer.setPixelRatio(ratio); this.renderer.setSize(w, h, false); this.composer.setPixelRatio(ratio); this.composer.setSize(w, h); }
  /** `film` is one of the scenes in stage.js. */
  render(film) {
    const { scene, cam } = film;
    if (!this.on) { this.renderer.setRenderTarget(null); this.renderer.render(scene, cam); return; }
    const u = this.fog.material.uniforms, { sun, mist } = scene.userData;
    this.base.scene = this.ao.scene = scene; this.base.camera = this.ao.camera = cam;
    // blades of grass are too thin for the occlusion step
    const thin = film.thin ?? []; const draw = this.ao._renderOverride; if (!this.ao.patched) { this.ao.patched = true; this.ao._renderOverride = (...a) => { this.thin.forEach((o) => { o.visible = false; }); draw.apply(this.ao, a); this.thin.forEach((o) => { o.visible = true; }); }; } this.thin = thin;
    scene.updateMatrixWorld(); cam.updateMatrixWorld();
    u.inv.value.multiplyMatrices(cam.matrixWorld, cam.projectionMatrixInverse); u.eye.value.setFromMatrixPosition(cam.matrixWorld);
    u.density.value = mist?.density ?? 0; if (mist) { u.air.value.copy(mist.air); u.sunColor.value.copy(mist.sun); u.time.value = mist.time; mist.lamps.forEach((l, i) => { const v = l.getWorldPosition(new THREE.Vector3()); u.lamps.value[i].set(v.x, v.y, v.z, l.intensity * 0.035); }); }
    u.sun.value = sun.shadow.matrix; u.tShadow.value = sun.shadow.map?.texture ?? null; u.tDepth.value = this.ao.normalRenderTarget.depthTexture;
    this.composer.render();
  }
}
